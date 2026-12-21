// T-MOB-05a (D-128): what can go wrong between asking for the model and its answer. The raw value
// is the code a caller sees. Not reviewed or endorsed by the IRS.

enum ModelError: String, Error, Sendable, CustomStringConvertible {
    /// The app holds no models folder, or no catalog in it.
    case notBundled = "MODEL_NOT_BUNDLED"
    /// The catalog is not valid JSON, or a model in it is not a shape the runtime can load.
    case catalogBad = "MODEL_CATALOG_BAD"
    /// A model file is not where it should be.
    case fileMissing = "MODEL_FILE_MISSING"
    /// The model's files and a margin do not fit in the memory iOS says the app may still use.
    case noMemory = "MODEL_NO_MEMORY"
    /// llama.cpp could not load the model file (it is not a model, or it is damaged).
    case loadFailed = "MODEL_LOAD_FAILED"
    /// llama.cpp could not make a context for the model.
    case contextFailed = "MODEL_CONTEXT_FAILED"
    /// llama.cpp could not load the model's image encoder.
    case imageEncoderFailed = "MODEL_IMAGE_ENCODER_FAILED"
    /// Nothing is loaded.
    case notLoaded = "MODEL_NOT_LOADED"
    /// An image was given to a model loaded without its image encoder.
    case noImageSupport = "MODEL_NO_IMAGE_SUPPORT"
    /// The model's chat template could not be applied.
    case templateFailed = "MODEL_TEMPLATE_FAILED"
    /// The prompt could not be split into tokens.
    case tokenizeFailed = "MODEL_TOKENIZE_FAILED"
    /// The prompt and the answer it asks for do not fit in the model's context.
    case promptTooLong = "MODEL_PROMPT_TOO_LONG"
    /// llama.cpp failed while processing tokens.
    case decodeFailed = "MODEL_DECODE_FAILED"
    /// The picture could not be turned into tokens.
    case imageFailed = "MODEL_IMAGE_FAILED"
    /// A reading adapter was asked for, and the model has none: its entry has none, or its file is
    /// not there at its exact size, or it was not loaded; or a picture was read with it.
    case noReadingAdapter = "MODEL_NO_READING_ADAPTER"
    /// llama.cpp could not load the reading adapter (it is not an adapter for this model, or it is
    /// damaged).
    case adapterFailed = "MODEL_ADAPTER_FAILED"
    /// The page asked to read with a layout the app does not know.
    case badRequest = "MODEL_BAD_REQUEST"

    var description: String { rawValue }
}
