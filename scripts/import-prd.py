"""Keep the complete PRD locally and publish only a topic search index."""
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
word = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
relationship = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"


def text(element):
    pieces = []
    for item in element.iter():
        if item.tag == word + "t":
            pieces.append(item.text or "")
        elif item.tag == word + "tab":
            pieces.append("\t")
        elif item.tag in (word + "br", word + "cr"):
            pieces.append("\n")
    return "".join(pieces).strip()


def extract(path):
    with ZipFile(path) as doc:
        body = ET.fromstring(doc.read("word/document.xml")).find(word + "body")
        header = ET.fromstring(doc.read("word/header1.xml"))
        rels = ET.fromstring(doc.read("word/_rels/document.xml.rels"))
    links = {item.get("Id"): item.get("Target") for item in rels if item.get("Type").endswith("/hyperlink")}
    pages = [[]]
    for block in body:
        if block.tag == word + "p":
            style = block.find(f"{word}pPr/{word}pStyle")
            if block.find(f"{word}pPr/{word}pageBreakBefore") is not None:
                pages.append([])
            if not text(block):
                continue
            if style is not None and style.get(word + "val") in ("Heading1", "Title"):
                pages[-1].append({"title": text(block), "blocks": []})
                continue
            entry = {"text": text(block)}
            for link in block.iter(word + "hyperlink"):
                url = links.get(link.get(relationship))
                if url:
                    entry.setdefault("links", []).append({"label": text(link), "url": url})
        elif block.tag == word + "tbl":
            rows = []
            for row in block.findall(word + "tr"):
                rows.append(["\n".join(text(p) for p in cell.findall(word + "p"))
                             for cell in row.findall(word + "tc")])
            entry = {"columns": rows[0], "rows": rows[1:]}
        elif block.tag == word + "sectPr":
            continue
        else:
            raise ValueError(f"Unsupported PRD content: {block.tag}")
        pages[-1][-1]["blocks"].append(entry)

    # A changed document structure should fail the build instead of dropping content.
    data = {"header": text(header), "pages": pages}
    source = "".join(item.text or "" for item in body.iter(word + "t"))
    fragments = []
    for page in pages:
        for section in page:
            fragments.append(section["title"])
            for entry in section["blocks"]:
                if "text" in entry:
                    fragments.append(entry["text"])
                else:
                    fragments.extend(entry["columns"])
                    for row in entry["rows"]:
                        fragments.extend(row)
    if "".join(source.split()) != "".join("".join(fragments).split()):
        raise ValueError("PRD content differs from the generated reference")
    return data


def build_index(data):
    # A topic can start in a heading, a paragraph or the first cell of a row.
    # Unnumbered sections supply context for product questions as well.
    sections = {
        "FocusPom 产品需求文档": "about", "谁会使用，以及怎样算成功": "audience",
        "本期范围与优先级": "P0", "产品边界": "limits", "计时与休息": "F01",
        "周期计算与核对": "K06", "任务、记录与数据保存": "T01",
        "个人助手的回答规则": "K01", "验收方案与发布标准": "checks", "通过标准": "release",
    }
    terms = defaultdict(set)

    def add(topic, fragment):
        value = unicodedata.normalize("NFKC", fragment).lower()
        for word in re.findall(r"[\u4e00-\u9fff]+", value):
            terms[topic].update(word[i:i+2] for i in range(len(word) - 1))

    def key(value, fallback):
        match = re.match(r"^([FTRKA]\d{2}|P[01])(?:\u3000|$)", value)
        return match[1] if match else fallback

    for page in data["pages"]:
        for section in page:
            title = section["title"]
            topic = key(title, sections.get(title))
            if not topic:
                raise ValueError(f"Missing topic for {title}")
            add(topic, title)
            for block in section["blocks"]:
                if "text" in block:
                    value = block["text"]
                    label = "future" if value.startswith("后续待评估") else key(value, topic)
                    add(label, value)
                else:
                    for row in block["rows"]:
                        label = key(row[0], topic)
                        for cell in block["columns"] + row:
                            add(label, cell)
    return {key: " ".join(sorted(words)) for key, words in terms.items()}


def write_json(name, value):
    output = root / "src" / name
    content = json.dumps(value, ensure_ascii=False, indent=2) + "\n"
    if not output.exists() or output.read_text(encoding="utf-8") != content:
        output.write_text(content, encoding="utf-8")


if __name__ == "__main__":
    data = extract(root / "FocusPom-PRD.docx")
    index = build_index(data)
    write_json("prd-data.json", data)
    write_json("prd-index.json", index)
    print(f"Verified {len(data['pages'])} PRD pages and indexed {len(index)} topics.")
