// T-MOB-05a (D-128, D-120 g): whether a model's files fit in the memory the app may still use.
// The rule is a first guess: the files plus a fixed margin. T-MOB-05b calibrates it with the
// footprints the smoke run records on the owner's iPhone. Not reviewed or endorsed by the IRS.

enum MemoryBudget {
    /// Room beyond the model's files: the context, the work buffers and the rest of the app.
    static let margin: UInt64 = 512 * 1024 * 1024

    /// The memory a model with these files in total needs.
    static func required(fileBytes: UInt64) -> UInt64 {
        fileBytes + margin
    }

    /// Whether `available` is enough. An `available` of 0 means iOS gave no figure (the Simulator),
    /// and then the model is allowed.
    static func allows(required: UInt64, available: UInt64) -> Bool {
        available == 0 || available >= required
    }
}
