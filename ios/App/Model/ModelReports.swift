// T-MOB-05a (D-128): what the runtime reports: how loading went, how a request went, and the
// request itself. Times are milliseconds. Memory is in bytes. The reports hold no text of a
// request except the answer, and nothing here is logged or written. Not reviewed or endorsed by
// the IRS.
import CoreGraphics

struct LoadReport: Codable, Sendable, Equatable {
    let modelID: String
    /// Whether the model runs on the GPU (an iPhone) or the CPU (the Simulator).
    let gpu: Bool
    let loadMs: Double
    /// The model's files together.
    let fileBytes: UInt64
    /// What iOS said the app could still allocate before loading, and after. 0 on the Simulator.
    let availableBefore: UInt64
    let availableAfter: UInt64
    /// The app's memory footprint after loading.
    let footprintAfter: UInt64
}

enum StopReason: String, Codable, Sendable, Equatable {
    case endOfText = "end-of-text"
    case endOfAnswer = "end-of-answer"
    case maxTokens = "max-tokens"
    case cancelled
}

struct GenerateReport: Codable, Sendable, Equatable {
    let text: String
    /// The positions the prompt took; for a prompt with a picture, where the picture's encoder
    /// left the next free position.
    let promptTokens: Int
    /// From the start of the request to the end of the prompt, a picture's encoding included.
    let promptMs: Double
    /// From the start of the request to the first token that is not an end token; nil if the first
    /// token ended the text.
    let firstTokenMs: Double?
    let generatedTokens: Int
    /// From the end of the prompt to the end of the answer.
    let generateMs: Double
    let stopReason: StopReason
    /// The larger of the footprints taken after the prompt and at the end.
    let footprintPeak: UInt64
}

struct GenerateRequest: Sendable {
    let system: String
    let user: String
    /// A page picture, for a model loaded with its image encoder.
    let image: CGImage?
    let maxTokens: Int
    var stopAtAnswerEnd = false
}
