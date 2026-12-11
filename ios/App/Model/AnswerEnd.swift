// T-MOB-05e (D-130 g): find the end of the first object in streamed read text.
// JSON syntax and source checks are the reading guard's job.
struct AnswerEnd {
    private var depth = 0
    private var inString = false
    private var escaped = false
    private(set) var ended = false

    /// Keep the preamble and the object, including the closing brace.
    mutating func keep(_ piece: String) -> String {
        if ended { return "" }
        let scalars = piece.unicodeScalars
        for index in scalars.indices {
            let scalar = scalars[index]
            if depth == 0 {
                if scalar == "{" { depth = 1 }
            } else if inString {
                if escaped { escaped = false }
                else if scalar == "\\" { escaped = true }
                else if scalar == "\"" { inString = false }
            } else {
                switch scalar {
                case "\"": inString = true
                case "{": depth += 1
                case "}":
                    depth -= 1
                    if depth == 0 {
                        ended = true
                        return String(scalars[...index])
                    }
                default: break
                }
            }
        }
        return piece
    }
}
