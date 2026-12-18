import { z } from "zod";

export const SupportedLanguageSchema = z.enum([
  "python",
  "javascript",
  "typescript",
  "cpp",
  "c",
  "java",
  "rust",
  "go",
  "csharp",
  "kotlin",
  "swift",
  "ruby",
  "php",
  "scala",
  "dart",
  "haskell",
]);

export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export interface LanguageSpec {
  id: SupportedLanguage;
  label: string;
  monaco: string;
  piston: { language: string; version: string; filename: string };
  judge0Id: number;
  commentPrefix: string;
}

export const SUPPORTED_LANGUAGES: LanguageSpec[] = [
  {
    id: "python",
    label: "Python 3",
    monaco: "python",
    piston: { language: "python", version: "3.10.0", filename: "main.py" },
    judge0Id: 71,
    commentPrefix: "#",
  },
  {
    id: "javascript",
    label: "JavaScript",
    monaco: "javascript",
    piston: { language: "javascript", version: "18.15.0", filename: "main.js" },
    judge0Id: 63,
    commentPrefix: "//",
  },
  {
    id: "typescript",
    label: "TypeScript",
    monaco: "typescript",
    piston: { language: "typescript", version: "5.0.3", filename: "main.ts" },
    judge0Id: 74,
    commentPrefix: "//",
  },
  {
    id: "cpp",
    label: "C++",
    monaco: "cpp",
    piston: { language: "c++", version: "10.2.0", filename: "main.cpp" },
    judge0Id: 54,
    commentPrefix: "//",
  },
  {
    id: "c",
    label: "C",
    monaco: "c",
    piston: { language: "c", version: "10.2.0", filename: "main.c" },
    judge0Id: 50,
    commentPrefix: "//",
  },
  {
    id: "go",
    label: "Go",
    monaco: "go",
    piston: { language: "go", version: "1.16.2", filename: "main.go" },
    judge0Id: 60,
    commentPrefix: "//",
  },
  {
    id: "ruby",
    label: "Ruby",
    monaco: "ruby",
    piston: { language: "ruby", version: "3.0.1", filename: "main.rb" },
    judge0Id: 72,
    commentPrefix: "#",
  },
  {
    id: "swift",
    label: "Swift",
    monaco: "swift",
    piston: { language: "swift", version: "5.3.3", filename: "main.swift" },
    judge0Id: 83,
    commentPrefix: "//",
  },
  {
    id: "java",
    label: "Java",
    monaco: "java",
    piston: { language: "java", version: "15.0.2", filename: "Main.java" },
    judge0Id: 62,
    commentPrefix: "//",
  },
  {
    id: "rust",
    label: "Rust",
    monaco: "rust",
    piston: { language: "rust", version: "1.68.2", filename: "main.rs" },
    judge0Id: 73,
    commentPrefix: "//",
  },
  {
    id: "csharp",
    label: "C#",
    monaco: "csharp",
    piston: { language: "csharp", version: "6.12.0", filename: "Main.cs" },
    judge0Id: 51,
    commentPrefix: "//",
  },
  {
    id: "kotlin",
    label: "Kotlin",
    monaco: "kotlin",
    piston: { language: "kotlin", version: "1.8.20", filename: "Main.kt" },
    judge0Id: 78,
    commentPrefix: "//",
  },
  {
    id: "php",
    label: "PHP",
    monaco: "php",
    piston: { language: "php", version: "8.2.3", filename: "main.php" },
    judge0Id: 68,
    commentPrefix: "//",
  },
  {
    id: "scala",
    label: "Scala",
    monaco: "scala",
    piston: { language: "scala", version: "3.2.2", filename: "Main.scala" },
    judge0Id: 81,
    commentPrefix: "//",
  },
  {
    id: "dart",
    label: "Dart",
    monaco: "dart",
    piston: { language: "dart", version: "2.19.6", filename: "main.dart" },
    judge0Id: 90,
    commentPrefix: "//",
  },
  {
    id: "haskell",
    label: "Haskell",
    monaco: "plaintext",
    piston: { language: "haskell", version: "9.0.1", filename: "main.hs" },
    judge0Id: 61,
    commentPrefix: "--",
  },
];

export const LANGUAGE_BY_ID = new Map<SupportedLanguage, LanguageSpec>(
  SUPPORTED_LANGUAGES.map((l) => [l.id, l])
);

interface ParamSpec {
  name: string;
  pyType: string;
}

interface ParsedSignature {
  snakeName: string;
  camelName: string;
  params: ParamSpec[];
  returnPyType: string;
  usesJsonDumps: boolean;
}

function toCamelCase(snake: string): string {
  return snake.replace(/_([a-z0-9])/g, (_, ch: string) => ch.toUpperCase());
}

function parsePythonSignature(
  pyCode: string | undefined,
  fallbackTitle: string
): ParsedSignature {
  const defaultSnake = fallbackTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "") || "solve";

  if (!pyCode) {
    return {
      snakeName: defaultSnake,
      camelName: toCamelCase(defaultSnake),
      params: [{ name: "data", pyType: "list[int]" }],
      returnPyType: "int",
      usesJsonDumps: false,
    };
  }

  const matches = [
    ...pyCode.matchAll(/^def\s+(\w+)\(([^)]*)\)\s*(?:->\s*([^:]+))?:/gm),
  ];
  const mainMatch = matches[matches.length - 1];
  const snakeName = mainMatch?.[1] || defaultSnake;
  const rawParams = mainMatch?.[2] || "";
  const returnPyType = (mainMatch?.[3] || "int").trim();

  const params: ParamSpec[] = rawParams
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((part, idx) => {
      const colonIdx = part.indexOf(":");
      if (colonIdx === -1) {
        return { name: part || `arg${idx + 1}`, pyType: "list[int]" };
      }
      return {
        name: part.slice(0, colonIdx).trim() || `arg${idx + 1}`,
        pyType: part.slice(colonIdx + 1).trim(),
      };
    });

  const usesJsonDumps = /print\(\s*json\.dumps/.test(pyCode);
  return {
    snakeName,
    camelName: toCamelCase(snakeName),
    params,
    returnPyType,
    usesJsonDumps,
  };
}

function mapPyToTsType(pyType: string): string {
  switch (pyType) {
    case "int":
    case "float":
      return "number";
    case "bool":
      return "boolean";
    case "str":
      return "string";
    case "list[int]":
    case "list[float]":
      return "number[]";
    case "list[str]":
      return "string[]";
    case "list[bool]":
      return "boolean[]";
    case "list[list[int]]":
      return "number[][]";
    case "list[list[str]]":
      return "string[][]";
    case "list":
      return "unknown[]";
    default:
      return "unknown";
  }
}

function defaultTsValue(pyType: string): string {
  switch (pyType) {
    case "int":
    case "float":
      return "0";
    case "bool":
      return "false";
    case "str":
      return `""`;
    default:
      return "[]";
  }
}

function mapPyToGoType(pyType: string): string {
  switch (pyType) {
    case "int":
      return "int";
    case "float":
      return "float64";
    case "bool":
      return "bool";
    case "str":
      return "string";
    case "list[int]":
      return "[]int";
    case "list[float]":
      return "[]float64";
    case "list[str]":
      return "[]string";
    case "list[bool]":
      return "[]bool";
    case "list[list[int]]":
      return "[][]int";
    case "list[list[str]]":
      return "[][]string";
    default:
      return "[]any";
  }
}

function defaultGoValue(pyType: string): string {
  switch (pyType) {
    case "int":
    case "float":
      return "0";
    case "bool":
      return "false";
    case "str":
      return `""`;
    default:
      return "nil";
  }
}

function mapPyToCppType(pyType: string): string {
  switch (pyType) {
    case "int":
      return "long long";
    case "float":
      return "double";
    case "bool":
      return "bool";
    case "str":
      return "string";
    case "list[int]":
      return "vector<long long>";
    case "list[float]":
      return "vector<double>";
    case "list[str]":
      return "vector<string>";
    case "list[bool]":
      return "vector<bool>";
    case "list[list[int]]":
      return "vector<vector<long long>>";
    case "list[list[str]]":
      return "vector<vector<string>>";
    default:
      return "vector<long long>";
  }
}

function defaultCppValue(pyType: string): string {
  switch (pyType) {
    case "int":
    case "float":
      return "0";
    case "bool":
      return "false";
    case "str":
      return `""`;
    default:
      return "{}";
  }
}

function buildJsStarter(sig: ParsedSignature, title: string, isTs: boolean): string {
  const paramsSig = sig.params
    .map((p) =>
      isTs ? `${toCamelCase(p.name)}: ${mapPyToTsType(p.pyType)}` : toCamelCase(p.name)
    )
    .join(", ");
  const retAnnot = isTs ? `: ${mapPyToTsType(sig.returnPyType)}` : "";
  const defaultRet = defaultTsValue(sig.returnPyType);
  const importFs = isTs
    ? `import * as fs from "fs";\n\n`
    : `const fs = require("fs");\n\n`;

  const parseArgs = sig.params
    .map((_, idx) => `JSON.parse(lines[${idx}] ?? "null")`)
    .join(", ");

  const printLine =
    sig.returnPyType === "str" && !sig.usesJsonDumps
      ? `console.log(String(res));`
      : sig.returnPyType === "int" || sig.returnPyType === "float"
      ? `console.log(res);`
      : `console.log(JSON.stringify(res));`;

  return `// ${title}
${importFs}function ${sig.camelName}(${paramsSig})${retAnnot} {
  // Write your solution here
  return ${defaultRet};
}

const rawInput = fs.readFileSync(0, "utf8").trim();
const lines = rawInput ? rawInput.split(/\\r?\\n/) : [];
const res = ${sig.camelName}(${parseArgs});
${printLine}`;
}

function buildRubyStarter(sig: ParsedSignature, title: string): string {
  const paramsSig = sig.params.map((p) => p.name).join(", ");
  const defaultRet = defaultTsValue(sig.returnPyType);
  const parseArgs = sig.params
    .map((_, idx) => `JSON.parse(lines[${idx}] || "null")`)
    .join(", ");
  const printExpr =
    sig.returnPyType === "str" && !sig.usesJsonDumps
      ? `puts res.to_s`
      : `puts JSON.generate(res)`;

  return `# ${title}
require "json"

def ${sig.snakeName}(${paramsSig})
  # Write your solution here
  ${defaultRet}
end

lines = STDIN.read.strip.lines.map(&:strip)
res = ${sig.snakeName}(${parseArgs})
${printExpr}`;
}

function buildGoStarter(sig: ParsedSignature, title: string): string {
  const paramsSig = sig.params
    .map((p) => `${toCamelCase(p.name)} ${mapPyToGoType(p.pyType)}`)
    .join(", ");
  const retType = mapPyToGoType(sig.returnPyType);
  const defaultRet = defaultGoValue(sig.returnPyType);

  const argInits = sig.params
    .map((p, idx) => {
      const goType = mapPyToGoType(p.pyType);
      const varName = `arg${idx}`;
      return `\tvar ${varName} ${goType}\n\tif len(lines) > ${idx} {\n\t\t_ = json.Unmarshal([]byte(lines[${idx}]), &${varName})\n\t}`;
    })
    .join("\n");

  const callArgs = sig.params.map((_, idx) => `arg${idx}`).join(", ");

  const printBlock =
    sig.returnPyType === "str" && !sig.usesJsonDumps
      ? `\tfmt.Println(res)`
      : `\tout, _ := json.Marshal(res)\n\tfmt.Println(string(out))`;

  return `// ${title}
package main

import (
\t"encoding/json"
\t"fmt"
\t"io"
\t"os"
\t"strings"
)

func ${sig.camelName}(${paramsSig}) ${retType} {
\t// Write your solution here
\treturn ${defaultRet}
}

func main() {
\traw, _ := io.ReadAll(os.Stdin)
\ttrimmed := strings.TrimSpace(string(raw))
\tvar lines []string
\tif trimmed != "" {
\t\tlines = strings.Split(strings.ReplaceAll(trimmed, "\\r\\n", "\\n"), "\\n")
\t}
${argInits}
\tres := ${sig.camelName}(${callArgs})
${printBlock}
}`;
}

function cppParseExpr(pyType: string, lineExpr: string): string {
  switch (pyType) {
    case "int":
      return `s2hParseInt(${lineExpr})`;
    case "float":
      return `stod(${lineExpr})`;
    case "str":
      return `s2hParseStr(${lineExpr})`;
    case "list[str]":
      return `s2hParseStrVec(${lineExpr})`;
    case "list[list[int]]":
      return `s2hParse2DIntVec(${lineExpr})`;
    default:
      return `s2hParseIntVec(${lineExpr})`;
  }
}

function buildCppStarter(sig: ParsedSignature, title: string): string {
  const paramsSig = sig.params
    .map((p) => `${mapPyToCppType(p.pyType)} ${toCamelCase(p.name)}`)
    .join(", ");
  const retType = mapPyToCppType(sig.returnPyType);
  const defaultRet = defaultCppValue(sig.returnPyType);

  const argLines = sig.params
    .map((p, idx) => `    auto arg${idx} = ${cppParseExpr(p.pyType, `lines[${idx}]`)};`)
    .join("\n");
  const callArgs = sig.params.map((_, idx) => `arg${idx}`).join(", ");

  let printStmt = `    s2hPrint(res);`;
  if (sig.returnPyType === "str" && !sig.usesJsonDumps) {
    printStmt = `    cout << res << "\\n";`;
  } else if (sig.returnPyType === "str" && sig.usesJsonDumps) {
    printStmt = `    cout << "\\"" << res << "\\"" << "\\n";`;
  }

  return `// ${title}
#include <iostream>
#include <vector>
#include <string>
#include <sstream>
#include <algorithm>
#include <unordered_map>
#include <unordered_set>
using namespace std;

// --- Compact stdin/JSON parser helpers (no edits needed) ---
inline long long s2hParseInt(const string& s) { return stoll(s); }
inline string s2hParseStr(string s) {
    size_t a = s.find('"'), b = s.rfind('"');
    if (a != string::npos && b != string::npos && b > a) return s.substr(a + 1, b - a - 1);
    return s;
}
inline vector<long long> s2hParseIntVec(const string& s) {
    vector<long long> out; string cur;
    for (char c : s) {
        if ((c >= '0' && c <= '9') || c == '-') cur += c;
        else if (!cur.empty()) { out.push_back(stoll(cur)); cur.clear(); }
    }
    if (!cur.empty()) out.push_back(stoll(cur));
    return out;
}
inline vector<string> s2hParseStrVec(const string& s) {
    vector<string> out; bool inQ = false; string cur;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == '"' && (i == 0 || s[i - 1] != '\\\\')) {
            if (inQ) { out.push_back(cur); cur.clear(); }
            inQ = !inQ;
        } else if (inQ) cur += s[i];
    }
    return out;
}
inline vector<vector<long long>> s2hParse2DIntVec(const string& s) {
    vector<vector<long long>> out; int depth = 0; size_t start = string::npos;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == '[') { if (depth == 1) start = i; depth++; }
        else if (s[i] == ']') { depth--; if (depth == 1 && start != string::npos) out.push_back(s2hParseIntVec(s.substr(start, i - start + 1))); }
    }
    return out;
}
inline void s2hPrint(long long v) { cout << v << "\\n"; }
inline void s2hPrint(double v) { cout << v << "\\n"; }
inline void s2hPrint(bool v) { cout << (v ? "true" : "false") << "\\n"; }
inline void s2hPrint(const vector<long long>& v) {
    cout << "[";
    for (size_t i = 0; i < v.size(); i++) cout << (i ? ", " : "") << v[i];
    cout << "]\\n";
}
inline void s2hPrint(const vector<string>& v) {
    cout << "[";
    for (size_t i = 0; i < v.size(); i++) cout << (i ? ", " : "") << "\\"" << v[i] << "\\"";
    cout << "]\\n";
}
inline void s2hPrint(const vector<vector<long long>>& v) {
    cout << "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i) cout << ", ";
        cout << "[";
        for (size_t j = 0; j < v[i].size(); j++) cout << (j ? ", " : "") << v[i][j];
        cout << "]";
    }
    cout << "]\\n";
}
// ----------------------------------------------------------

${retType} ${sig.camelName}(${paramsSig}) {
    // Write your solution here
    return ${defaultRet};
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    vector<string> lines;
    string line;
    while (getline(cin, line)) {
        if (!line.empty() && line.back() == '\\r') line.pop_back();
        if (!line.empty()) lines.push_back(line);
    }
    lines.resize(max<size_t>(lines.size(), ${sig.params.length}));
${argLines}
    auto res = ${sig.camelName}(${callArgs});
${printStmt}
    return 0;
}`;
}

function buildSwiftStarter(sig: ParsedSignature, title: string): string {
  const paramsSig = sig.params
    .map((p) => {
      const t =
        p.pyType === "int"
          ? "Int"
          : p.pyType === "float"
          ? "Double"
          : p.pyType === "bool"
          ? "Bool"
          : p.pyType === "str"
          ? "String"
          : p.pyType === "list[str]"
          ? "[String]"
          : p.pyType === "list[list[int]]"
          ? "[[Int]]"
          : "[Int]";
      return `_ ${toCamelCase(p.name)}: ${t}`;
    })
    .join(", ");

  const retType =
    sig.returnPyType === "int"
      ? "Int"
      : sig.returnPyType === "float"
      ? "Double"
      : sig.returnPyType === "bool"
      ? "Bool"
      : sig.returnPyType === "str"
      ? "String"
      : sig.returnPyType === "list[str]"
      ? "[String]"
      : sig.returnPyType === "list[list[int]]"
      ? "[[Int]]"
      : "[Int]";

  const defVal =
    retType === "Int" || retType === "Double"
      ? "0"
      : retType === "Bool"
      ? "false"
      : retType === "String"
      ? `""`
      : "[]";

  const parseVars = sig.params
    .map((p, idx) => {
      const t =
        p.pyType === "int"
          ? "Int.self"
          : p.pyType === "float"
          ? "Double.self"
          : p.pyType === "bool"
          ? "Bool.self"
          : p.pyType === "str"
          ? "String.self"
          : p.pyType === "list[str]"
          ? "[String].self"
          : p.pyType === "list[list[int]]"
          ? "[[Int]].self"
          : "[Int].self";
      return `let arg${idx} = try JSONDecoder().decode(${t}, from: Data(lines[${idx}].utf8))`;
    })
    .join("\n");

  const callArgs = sig.params.map((_, idx) => `arg${idx}`).join(", ");
  const printRes =
    sig.returnPyType === "str" && !sig.usesJsonDumps
      ? `print(res)`
      : sig.returnPyType === "bool"
      ? `print(res ? "true" : "false")`
      : sig.returnPyType === "int" || sig.returnPyType === "float"
      ? `print(res)`
      : `let outData = try JSONEncoder().encode(res)\nprint(String(data: outData, encoding: .utf8) ?? "[]")`;

  return `// ${title}
import Foundation

func ${sig.camelName}(${paramsSig}) -> ${retType} {
    // Write your solution here
    return ${defVal}
}

let raw = String(data: FileHandle.standardInput.readDataToEndOfFile(), encoding: .utf8) ?? ""
let lines = raw.split(separator: "\\n").map { String($0).trimmingCharacters(in: .whitespacesAndNewlines) }
${parseVars}
let res = ${sig.camelName}(${callArgs})
${printRes}`;
}

function shouldReplaceWeakStarter(
  language: SupportedLanguage,
  existing: string,
  sampleInput?: string
): boolean {
  const sampleLooksJson = Boolean(
    sampleInput && /^[\s]*(\[|"|\{|true|false|-?\d)/.test(sampleInput)
  );
  if (language === "cpp") {
    if (!/\bint\s+main\s*\(/.test(existing)) return true;
    if (/return\s+0\s*;\s*\}\s*$/.test(existing) && !existing.includes("cout")) {
      return true;
    }
    if (sampleLooksJson && sampleInput?.trim().startsWith("[") && existing.includes("cin >> n")) {
      return true;
    }
    if (sampleLooksJson && sampleInput?.trim().startsWith('"') && existing.includes("cin >> a >> b")) {
      return true;
    }
  }
  return false;
}

/**
 * Returns runnable starter code for any of the 16 supported languages across
 * every problem in the catalog, synthesizing typed JSON-line stdin harnesses
 * whenever a problem only includes Python/partial templates.
 */
export function getStarterCodeForLanguage(
  starterCode: Partial<Record<SupportedLanguage, string>>,
  language: SupportedLanguage,
  problemTitle: string,
  sampleInput?: string
): string {
  const existing = starterCode[language];
  if (
    existing &&
    existing.trim().length > 0 &&
    !shouldReplaceWeakStarter(language, existing, sampleInput)
  ) {
    return existing;
  }

  const sig = parsePythonSignature(starterCode.python, problemTitle);

  switch (language) {
    case "python":
      return starterCode.python ?? `# ${problemTitle}\n`;
    case "javascript":
      return buildJsStarter(sig, problemTitle, false);
    case "typescript":
      return buildJsStarter(sig, problemTitle, true);
    case "cpp":
      return buildCppStarter(sig, problemTitle);
    case "go":
      return buildGoStarter(sig, problemTitle);
    case "ruby":
      return buildRubyStarter(sig, problemTitle);
    case "swift":
      return buildSwiftStarter(sig, problemTitle);
    case "c":
      return `// ${problemTitle}\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\nint main(void) {\n    char buf[4096];\n    while (fgets(buf, sizeof(buf), stdin)) {\n        // Parse stdin line here\n    }\n    printf("0\\n");\n    return 0;\n}`;
    case "rust":
      return `// ${problemTitle}\nuse std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    // Write your solution here\n    println!("{}", input.trim());\n}`;
    case "csharp":
      return `// ${problemTitle}\nusing System;\n\npublic class Program {\n    public static void Main() {\n        string input = Console.In.ReadToEnd().Trim();\n        // Write your solution here\n        Console.WriteLine(input);\n    }\n}`;
    case "kotlin":
      return `// ${problemTitle}\nfun main() {\n    val input = generateSequence(::readLine).joinToString("\\n").trim()\n    // Write your solution here\n    println(input)\n}`;
    case "php":
      return `<?php\n// ${problemTitle}\n$input = trim(stream_get_contents(STDIN));\n// Write your solution here\necho $input . "\\n";`;
    case "scala":
      return `// ${problemTitle}\nobject Main {\n  def main(args: Array[String]): Unit = {\n    val input = scala.io.Source.stdin.mkString.trim\n    // Write your solution here\n    println(input)\n  }\n}`;
    case "dart":
      return `// ${problemTitle}\nimport 'dart:io';\n\nvoid main() {\n  final input = stdin.readLineSync() ?? '';\n  // Write your solution here\n  print(input);\n}`;
    case "haskell":
      return `-- ${problemTitle}\nmain :: IO ()\nmain = do\n  input <- getContents\n  putStrLn input`;
    case "java":
      return existing && existing.trim().length > 0
        ? existing
        : `// ${problemTitle}\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}`;
  }
}
