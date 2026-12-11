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
    /// The files loaded together: the model, its image encoder if one was loaded, and the reading
    /// adapter if one was loaded.
    let fileBytes: UInt64
    /// What iOS said the app could still allocate before loading, and after. 0 on the Simulator.
    let availableBefore: UInt64
    let availableAfter: UInt64
    /// The app's memory footprint after loading.
    let footprintAfter: UInt64
    /// What the load was asked for (T-MOB-05d): the model's image encoder (the default), and the
    /// reading adapter (not the default). A report is saved with a key only when it is not the
    /// default, so results of an ordinary load stay as they were.
    var imageEncoder = true
    var readingAdapter = false
}

extension LoadReport {
    private enum CodingKeys: String, CodingKey {
        case modelID, gpu, loadMs, fileBytes, availableBefore, availableAfter, footprintAfter
        case imageEncoder, readingAdapter
    }

    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        modelID = try values.decode(String.self, forKey: .modelID)
        gpu = try values.decode(Bool.self, forKey: .gpu)
        loadMs = try values.decode(Double.self, forKey: .loadMs)
        fileBytes = try values.decode(UInt64.self, forKey: .fileBytes)
        availableBefore = try values.decode(UInt64.self, forKey: .availableBefore)
        availableAfter = try values.decode(UInt64.self, forKey: .availableAfter)
        footprintAfter = try values.decode(UInt64.self, forKey: .footprintAfter)
        imageEncoder = try values.decodeIfPresent(Bool.self, forKey: .imageEncoder) ?? true
        readingAdapter = try values.decodeIfPresent(Bool.self, forKey: .readingAdapter) ?? false
    }

    func encode(to encoder: Encoder) throws {
        var values = encoder.container(keyedBy: CodingKeys.self)
        try values.encode(modelID, forKey: .modelID)
        try values.encode(gpu, forKey: .gpu)
        try values.encode(loadMs, forKey: .loadMs)
        try values.encode(fileBytes, forKey: .fileBytes)
        try values.encode(availableBefore, forKey: .availableBefore)
        try values.encode(availableAfter, forKey: .availableAfter)
        try values.encode(footprintAfter, forKey: .footprintAfter)
        if !imageEncoder { try values.encode(imageEncoder, forKey: .imageEncoder) }
        if readingAdapter { try values.encode(readingAdapter, forKey: .readingAdapter) }
    }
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
    /// Read with the reading adapter attached (T-MOB-05d). For text only: a request with a picture
    /// and this set is refused. Every request without it runs with the adapter detached.
    var useReadingAdapter = false
}
