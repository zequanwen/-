#!/usr/bin/env python3
"""
题库转换工具：将 Excel/CSV 文件转换为 JSON 题库格式
用于 quiz-static 纯静态版本。

用法:
  python3 convert_quiz.py 题库.xlsx banks/my_bank.json
  python3 convert_quiz.py 题库.csv banks/my_bank.json
  python3 convert_quiz.py 题库.xlsx banks/my_bank.json --name "自定义名称"
"""

import json
import sys
import csv
from pathlib import Path


def convert_csv(filepath):
    questions = []
    with open(filepath, 'r', encoding='utf-8-sig') as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader):
            q = parse_row(row, i + 1)
            if q:
                questions.append(q)
    return questions


def convert_excel(filepath):
    from openpyxl import load_workbook
    wb = load_workbook(filepath, read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return []
    headers = [str(h).strip().lower() if h else '' for h in rows[0]]
    questions = []
    for i, row in enumerate(rows[1:], 2):
        if not row or not row[0]:
            continue
        row_dict = {}
        for j, val in enumerate(row):
            if j < len(headers):
                row_dict[headers[j]] = str(val).strip() if val is not None else ''
        q = parse_row(row_dict, i - 1)
        if q:
            questions.append(q)
    wb.close()
    return questions


def parse_row(row, row_num):
    def get(*keys):
        for k in keys:
            if k in row:
                return row[k].strip()
        return ''

    q_type_raw = get('type', '题型', 'tixing').lower()
    question = get('question', '题目', 'timu', '题干')
    if not question:
        return None

    if '判断' in q_type_raw or 'judge' in q_type_raw or 'tf' in q_type_raw:
        q_type = 'judge'
    elif '多选' in q_type_raw or 'multi' in q_type_raw or 'multiple' in q_type_raw:
        q_type = 'multi'
    elif '填空' in q_type_raw or 'blank' in q_type_raw or 'fill' in q_type_raw:
        q_type = 'fill'
    else:
        q_type = 'single'

    answer_raw = get('answer', '答案', 'daan')
    explanation = get('explanation', '解析', 'jiexi', '说明')
    category = get('category', '分类', 'fenlei', '类别')

    q = {
        'id': row_num,
        'type': q_type,
        'question': question,
        'answer': normalize_answer(answer_raw, q_type),
        'explanation': explanation,
        'category': category,
    }

    if q_type in ('single', 'multi'):
        options = {}
        for letter in 'ABCDE':
            val = get(f'option_{letter}', letter, f'选项{letter}', f'选项_{letter}')
            if val:
                options[letter] = val
        q['options'] = options
    elif q_type == 'judge':
        q['options'] = {'T': '正确', 'F': '错误'}

    return q


def normalize_answer(answer, q_type):
    answer = answer.strip().upper()
    if q_type == 'judge':
        if answer in ('对', '正确', 'T', 'TRUE', 'Y', 'YES', '√', 'A'):
            return 'T'
        elif answer in ('错', '错误', 'F', 'FALSE', 'N', 'NO', '×', 'B'):
            return 'F'
        return answer
    return answer


def convert(filepath, output=None, name=None):
    filepath = Path(filepath)
    if not filepath.exists():
        print(f"❌ 文件不存在: {filepath}")
        sys.exit(1)

    ext = filepath.suffix.lower()
    if ext == '.csv':
        questions = convert_csv(str(filepath))
    elif ext in ('.xlsx', '.xls'):
        questions = convert_excel(str(filepath))
    else:
        print(f"❌ 不支持的格式: {ext}（支持 .xlsx .xls .csv）")
        sys.exit(1)

    if output:
        output = Path(output)
    else:
        output = filepath.with_suffix('.json')

    bank = {
        'name': name or filepath.stem,
        'description': f'从 {filepath.name} 导入的题库',
        'questions': questions,
    }

    output.parent.mkdir(parents=True, exist_ok=True)
    with open(output, 'w', encoding='utf-8') as f:
        json.dump(bank, f, ensure_ascii=False, indent=2)

    print(f"✅ 转换完成: {filepath.name} → {output.name}")
    print(f"   题目数量: {len(questions)}")
    type_count = {}
    for q in questions:
        type_count[q['type']] = type_count.get(q['type'], 0) + 1
    type_names = {'single': '单选', 'multi': '多选', 'judge': '判断', 'fill': '填空'}
    for t, c in type_count.items():
        print(f"   {type_names.get(t, t)}: {c} 题")
    print(f"\n📌 接下来：")
    print(f"   1. 确认题库文件在 banks/ 目录下")
    print(f"   2. 在 banks/index.json 中添加：")
    print(f'      {{"id": "{output.stem}", "file": "{output.name}", "name": "{bank["name"]}"}}')
    print(f"   3. 重新部署/刷新页面")


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("用法: python3 convert_quiz.py <Excel或CSV文件> [输出JSON路径] [--name 题库名称]")
        print("示例: python3 convert_quiz.py 题库.xlsx banks/my_bank.json")
        sys.exit(0)

    filepath = sys.argv[1]
    output = None
    name = None

    for i, arg in enumerate(sys.argv[2:], 2):
        if arg == '--name' and i + 1 < len(sys.argv):
            name = sys.argv[i + 1]
        elif not arg.startswith('--') and not output:
            output = arg

    convert(filepath, output, name)
