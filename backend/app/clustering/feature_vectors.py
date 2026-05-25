from pathlib import Path
import javalang
import os
import pandas as pd


# Get the class name (and avoid inner classes)
def get_class_node(java_class_path):
    # Extract the class name for the name of the file
    class_name = os.path.splitext(os.path.basename(java_class_path))[0]

    with open(java_class_path) as f:
        tree = javalang.parse.parse(f.read())

    # scroll each parsed java file to extract the node and avoid other class declarations
    # in the same file
    for _, node in tree:
        if type(node) == javalang.tree.ClassDeclaration and node.name == class_name:
            return node  # class found

    return None


def get_fields(java_class_path):
    class_node = get_class_node(java_class_path)

    fields = set()  # Set to avoid duplicates

    # scroll all fields
    for field in class_node.fields:
        # scoll all declarators to support also:
        # int a, b;
        for decl in field.declarators:
            fields.add(decl.name)

    return fields


def get_methods(java_class_path):
    class_node = get_class_node(java_class_path)

    methods = set()

    for m in class_node.methods:
        methods.add(m.name)

    return methods


def get_fields_accessed_by_method(class_path, method_name):
    class_node = get_class_node(class_path)  # get the class node
    class_fields = get_fields(class_path)  # get all fields declared inside the class
    accessed = set()

    # scroll all methods and search for the required method
    for method in class_node.methods:
        if method.name == method_name:
            # search inside the required method the list of accessed fields
            # only consider fields declared inside the class
            for _, node in method:
                # MemberReference represents:
                # x, this.x, a.x, a.b.x
                if type(node) == javalang.tree.MemberReference:
                    # Case 1: x
                    if not node.qualifier:
                        accessed_field = node.member
                    else:
                        # Split the qualifier on dots to inspect
                        # "this"   -> ["this"]
                        # "a"      -> ["a"]
                        # "a.b"    -> ["a", "b"]
                        # "this.a" -> ["this", "a"]
                        parts = node.qualifier.split(".")

                        # Case 2: this.x / super.x
                        if parts[0] in ("this", "super"):
                            # this.x -> x
                            if len(parts) == 1:
                                accessed_field = node.member
                            # this.a.x -> a
                            else:
                                accessed_field = parts[1]

                        # Case 3: a.x / a.b.x -> a
                        else:
                            accessed_field = parts[0]

                    # Keep the candidate accessed_field only if it is
                    # actually a field declared in the current class
                    if accessed_field in class_fields:
                        accessed.add(accessed_field)

            break  # stop loop because we already analyzed the required method

    return accessed


def get_methods_accessed_by_method(class_path, method_name):
    class_node = get_class_node(class_path)  # get the class node
    class_methods = get_methods(class_path)  # get all methods declared inside the class
    accessed = set()

    # scroll all methods and search for the required method
    for method in class_node.methods:
        if method.name == method_name:
            # search inside the required method the list of accessed methods
            # only consider methods declared inside the class
            for _, node in method:
                if type(node) == javalang.tree.MethodInvocation:
                    # Count these calls:
                    # foo(), this.foo(), super.foo()
                    # Do not count obj.foo(), because that is a call on another object
                    if (not node.qualifier or node.qualifier in ("this", "super")) and node.member in class_methods:
                        accessed.add(node.member)

            break  # stop loop because we already analyzed the required method

    return accessed


def build_feature_vectors(class_path: Path) -> pd.DataFrame:

    fields = get_fields(class_path)
    methods = get_methods(class_path)
    columns = sorted(fields.union(methods))

    rows = []

    for method in sorted(methods):
        row = {"method_name": method}
        accessed_fields = get_fields_accessed_by_method(class_path, method)
        accessed_methods = get_methods_accessed_by_method(class_path, method)

        for col in columns:
            row[col] = int(col in accessed_fields or col in accessed_methods)

        rows.append(row)

    return pd.DataFrame(rows, columns=["method_name"] + columns)