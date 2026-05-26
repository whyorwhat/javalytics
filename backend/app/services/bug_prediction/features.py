from pathlib import Path
import re
import javalang

FEATURE_COLUMNS = [
    "MTH", "FLD", "RFC", "INT", "SZ", "CPX",
    "EX", "RET", "BCM", "NML", "WRD", "DCM",
]

JAVA_TYPE_DECLARATIONS = (
    javalang.tree.ClassDeclaration,
    javalang.tree.InterfaceDeclaration,
    javalang.tree.EnumDeclaration,
)

CONTROL_FLOW_NODES = (
    javalang.tree.IfStatement,
    javalang.tree.TernaryExpression,
    javalang.tree.SwitchStatement,
    javalang.tree.ForStatement,
    javalang.tree.WhileStatement,
    javalang.tree.DoStatement,
)


def parse_java_file(java_file: Path):
    try:
        source = java_file.read_text(encoding="utf-8", errors="ignore")
        return source, javalang.parse.parse(source)
    except Exception:
        return None, None


def count_words(text: str) -> int:
    return len(re.findall(r"\w+", text or ""))


def get_class_node(tree, java_file: Path):
    if tree is None:
        return None

    expected_name = java_file.stem

    for _, node in tree:
        if isinstance(node, JAVA_TYPE_DECLARATIONS) and node.name == expected_name:
            return node

    return None


def class_full_name(tree, class_name: str) -> str:
    package_name = tree.package.name if tree and tree.package else None
    return f"{package_name}.{class_name}" if package_name else class_name


def class_fields(class_node):
    fields = []

    for field in getattr(class_node, "fields", []):
        fields.extend(field.declarators)

    return fields


def class_methods(class_node):
    return list(getattr(class_node, "methods", []))


def class_comments(class_node):
    comments = []

    documentation = getattr(class_node, "documentation", None)
    if documentation:
        comments.append(documentation)

    for member in getattr(class_node, "body", []):
        documentation = getattr(member, "documentation", None)
        if documentation:
            comments.append(documentation)

    return comments


def compute_rfc(methods) -> int:
    public_methods = sum(1 for method in methods if "public" in method.modifiers)
    called_methods = set()

    for method in methods:
        for _, node in method:
            if isinstance(node, (javalang.tree.MethodInvocation, javalang.tree.SuperMethodInvocation)):
                called_methods.add(node.member)

    return public_methods + len(called_methods)


def compute_int(class_node) -> int:
    implements = getattr(class_node, "implements", None)
    return len(implements or [])


def compute_sz(method) -> int:
    return sum(1 for _, node in method if isinstance(node, javalang.tree.Statement))


def compute_cpx(method) -> int:
    return sum(1 for _, node in method if isinstance(node, CONTROL_FLOW_NODES))


def compute_ex(method) -> int:
    return len(method.throws or [])


def compute_ret(method) -> int:
    return sum(1 for _, node in method if isinstance(node, javalang.tree.ReturnStatement))


def extract_bug_feature_vector(java_file: Path) -> dict | None:
    _, tree = parse_java_file(java_file)
    class_node = get_class_node(tree, java_file)

    if class_node is None:
        return None

    methods = class_methods(class_node)
    fields = class_fields(class_node)
    comments = class_comments(class_node)

    sz = max((compute_sz(method) for method in methods), default=0)
    cpx = max((compute_cpx(method) for method in methods), default=0)
    ex = max((compute_ex(method) for method in methods), default=0)
    ret = max((compute_ret(method) for method in methods), default=0)

    wrd = sum(count_words(comment) for comment in comments)

    return {
        "class_name": class_full_name(tree, class_node.name),
        "MTH": len(methods),
        "FLD": len(fields),
        "RFC": compute_rfc(methods),
        "INT": compute_int(class_node),
        "SZ": sz,
        "CPX": cpx,
        "EX": ex,
        "RET": ret,
        "BCM": len(comments),
        "NML": sum(len(method.name) for method in methods) / len(methods) if methods else 0,
        "WRD": wrd,
        "DCM": wrd / sz if sz else 0,
    }