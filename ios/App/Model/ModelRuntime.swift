// T-MOB-05a (D-128): the on-device language model, run through llama.cpp. It loads a model from
// the files in the app, answers one request at a time (greedy decoding, so the same request gives
// the same text), optionally from a picture of a page, streams the text, and stops when its task
// is cancelled. On the Simulator it runs on the CPU only, because the Simulator's Metal driver
// crashes ggml (D-128 e); on an iPhone, on the GPU. llama.cpp's own logs are switched off (D-128 g).
// T-MOB-05d (D-130 b): a model may also be loaded with its reading adapter, a LoRA file built in
// this repository. The adapter is attached to the context only for a request that asks for it
// (`useReadingAdapter`, text only) and is detached before every other request, so explaining
// never runs with it, whatever request came before.
// This is the only file that imports llama. Nothing here logs, prints or writes anything: what a
// request holds is in memory for the length of the call and nowhere else. The model never
// computes an amount; this file only runs it. Not reviewed or endorsed by the IRS.
import CoreGraphics
import Darwin
import Dispatch
import Foundation
import os
internal import llama

/// The model's C state lives on one serial queue: llama.cpp calls block for seconds and a context
/// is not thread-safe.
actor ModelRuntime {
    /// Positions in one batch: the context's n_batch.
    private static let batchTokens = 512

    private let queue = DispatchSerialQueue(label: "model")
    nonisolated var unownedExecutor: UnownedSerialExecutor { queue.asUnownedSerialExecutor() }

    private var model: OpaquePointer?
    private var context: OpaquePointer?
    private var media: OpaquePointer?
    private var adapter: OpaquePointer?
    private var entry: ModelEntry?
    private var backendStarted = false

    /// The id of the model that is loaded, if any.
    var loadedModelID: String? { entry?.id }

    // MARK: Loading

    /// Loads a model, unloading the one before it. A model with an image encoder (`mmproj`) is
    /// loaded with it, unless `imageEncoder` is false. With `readingAdapter` true the model's
    /// reading adapter is loaded too (not attached: a request asks for that); a model installed
    /// without one is `noReadingAdapter`. Nothing stays loaded after a failure.
    func load(
        _ installed: InstalledModel,
        contextTokens: UInt32 = 4096,
        imageEncoder: Bool = true,
        readingAdapter: Bool = false
    ) throws(ModelError) -> LoadReport {
        unload()
        let started = Self.nanoseconds()
        guard var fileBytes = ModelCatalog.fileSize(installed.model) else { throw .fileMissing }
        let encoderFile = imageEncoder ? installed.mmproj : nil
        if let mmproj = encoderFile {
            guard let encoderBytes = ModelCatalog.fileSize(mmproj) else { throw .fileMissing }
            fileBytes += encoderBytes
        }
        var adapterFile: URL?
        if readingAdapter {
            guard let file = installed.readingAdapter else { throw .noReadingAdapter }
            guard let adapterBytes = ModelCatalog.fileSize(file) else { throw .fileMissing }
            fileBytes += adapterBytes
            adapterFile = file
        }
        let availableBefore = Self.availableMemory()
        guard MemoryBudget.allows(required: MemoryBudget.required(fileBytes: fileBytes), available: availableBefore) else {
            throw .noMemory
        }

        Self.silenceLogs()
        llama_backend_init()
        backendStarted = true
        let gpu = Self.usesGPU

        var modelParams = llama_model_default_params()
        modelParams.n_gpu_layers = gpu ? -1 : 0
        // On the CPU only, the device list holds the CPU alone, so ggml never touches Metal.
        var cpuOnly: [OpaquePointer?] = [ggml_backend_dev_by_type(GGML_BACKEND_DEVICE_TYPE_CPU), nil]
        let path = installed.model.path
        let loaded: OpaquePointer? = cpuOnly.withUnsafeMutableBufferPointer { devices in
            if !gpu { modelParams.devices = devices.baseAddress }
            return llama_model_load_from_file(path, modelParams)
        }
        guard let loadedModel = loaded else {
            unload()
            throw .loadFailed
        }
        model = loadedModel

        var contextParams = llama_context_default_params()
        contextParams.n_ctx = contextTokens
        contextParams.n_batch = UInt32(Self.batchTokens)
        contextParams.offload_kqv = gpu
        contextParams.op_offload = gpu
        guard let loadedContext = llama_init_from_model(loadedModel, contextParams) else {
            unload()
            throw .contextFailed
        }
        context = loadedContext

        if let mmproj = encoderFile {
            var mediaParams = mtmd_context_params_default()
            mediaParams.use_gpu = gpu
            mediaParams.print_timings = false
            guard let encoder = mtmd_init_from_file(mmproj.path, loadedModel, mediaParams) else {
                unload()
                throw .imageEncoderFailed
            }
            media = encoder
        }
        if let file = adapterFile {
            // Loaded here, attached by a request that asks for it (llama.h: llama_adapter_lora_init).
            guard let loadedAdapter = llama_adapter_lora_init(loadedModel, file.path) else {
                unload()
                throw .adapterFailed
            }
            adapter = loadedAdapter
        }
        entry = installed.entry

        return LoadReport(
            modelID: installed.entry.id,
            gpu: gpu,
            loadMs: Self.milliseconds(from: started, to: Self.nanoseconds()),
            fileBytes: fileBytes,
            availableBefore: availableBefore,
            availableAfter: Self.availableMemory(),
            footprintAfter: Self.footprint(),
            imageEncoder: imageEncoder,
            readingAdapter: readingAdapter
        )
    }

    /// Frees what is loaded, last made first. Safe to call when nothing is loaded.
    func unload() {
        if let media { mtmd_free(media) }
        if let context { llama_free(context) }
        // The adapter goes before the model it was made for (llama.h: valid while the model is).
        if let adapter { llama_adapter_lora_free(adapter) }
        if let model { llama_model_free(model) }
        media = nil
        context = nil
        adapter = nil
        model = nil
        entry = nil
        if backendStarted {
            llama_backend_free()
            backendStarted = false
        }
    }

    // MARK: Generating

    /// Answers one request. Every request starts from an empty context, so the same request gives
    /// the same text. `onPiece` gets the text as it is written, each call holding whole
    /// characters. If the calling task is cancelled the answer stops, with what was written so
    /// far, and the report says `cancelled`.
    func generate(
        _ request: GenerateRequest,
        onPiece: @escaping @Sendable (String) -> Void
    ) throws(ModelError) -> GenerateReport {
        guard let model, let context, let entry else { throw .notLoaded }
        // The adapter was trained on page text alone: it is never attached to a request with a
        // picture, and never when none was loaded.
        if request.useReadingAdapter, adapter == nil || request.image != nil { throw .noReadingAdapter }
        if request.image != nil, media == nil { throw .noImageSupport }
        let start = Self.nanoseconds()

        // Only a request that asks for the adapter runs with it. Every other request detaches it
        // first, so what an earlier request attached never reaches this one. llama.cpp changes
        // nothing when the adapters it is given are the ones already set (llama.h:
        // llama_set_adapters_lora; the scale is 1.0 because the adapter carries its own alpha).
        if request.useReadingAdapter, let adapter {
            var attached: [OpaquePointer?] = [adapter]
            var scales: [Float] = [1.0]
            guard llama_set_adapters_lora(context, &attached, 1, &scales) == 0 else { throw .adapterFailed }
        } else {
            guard llama_set_adapters_lora(context, nil, 0, nil) == 0 else { throw .adapterFailed }
        }

        // A request starts clean: nothing of the one before it is left in the context.
        llama_memory_clear(llama_get_memory(context), true)

        guard let vocab = llama_model_get_vocab(model) else { throw .tokenizeFailed }
        guard let batch = llama_batch_ext_init(context) else { throw .decodeFailed }
        defer { llama_batch_ext_free(batch) }
        let sampler = llama_sampler_chain_init(llama_sampler_chain_default_params())
        llama_sampler_chain_add(sampler, llama_sampler_init_greedy())
        defer { llama_sampler_free(sampler) }

        let userText = request.image == nil ? request.user : String(cString: mtmd_default_marker()) + "\n" + request.user
        guard let templated = Self.applyTemplate(model: model, system: request.system, user: userText) else {
            throw .templateFailed
        }
        let prompt = templated + entry.assistantPrefix

        let contextTokens = Int(llama_n_ctx(context))
        let wanted = max(request.maxTokens, 0)
        let promptPositions: Int32
        if let image = request.image {
            guard let encoder = media else { throw .noImageSupport }
            promptPositions = try Self.evaluate(image: image, prompt: prompt, media: encoder, context: context)
            guard Int(promptPositions) + wanted <= contextTokens else { throw .promptTooLong }
        } else {
            guard let tokens = Self.tokenize(prompt, vocab: vocab) else { throw .tokenizeFailed }
            guard tokens.count + wanted <= contextTokens else { throw .promptTooLong }
            try Self.evaluate(tokens: tokens, context: context, batch: batch)
            promptPositions = Int32(tokens.count)
        }
        let promptEnd = Self.nanoseconds()
        var peak = Self.footprint()

        var position = promptPositions
        var pieces = Utf8Pieces()
        var answerEnd = request.stopAtAnswerEnd ? AnswerEnd() : nil
        var text = ""
        var generated = 0
        var firstTokenMs: Double?
        var stop = StopReason.maxTokens
        while generated < request.maxTokens {
            if Task.isCancelled {
                stop = .cancelled
                break
            }
            let token = llama_sampler_sample(sampler, context, -1)
            if llama_vocab_is_eog(vocab, token) {
                stop = .endOfText
                break
            }
            if firstTokenMs == nil { firstTokenMs = Self.milliseconds(from: start, to: Self.nanoseconds()) }
            let piece = pieces.append(Self.bytes(of: token, vocab: vocab))
            let written = answerEnd?.keep(piece) ?? piece
            if !written.isEmpty {
                text += written
                onPiece(written)
            }
            generated += 1
            if answerEnd?.ended == true {
                stop = .endOfAnswer
                break
            }

            llama_batch_ext_clear(batch)
            let slot = llama_batch_ext_add_token(batch, 0, token)
            guard slot >= 0 else { throw .decodeFailed }
            var tokenPosition = position
            llama_batch_ext_set_pos(batch, slot, &tokenPosition)
            llama_batch_ext_set_output_logits(batch, slot, true)
            guard llama_process(context, LLAMA_PROCESS_TYPE_DECODE, batch) == 0 else { throw .decodeFailed }
            position += 1
        }
        let remainder = pieces.finish()
        let rest = answerEnd?.keep(remainder) ?? remainder
        if !rest.isEmpty {
            text += rest
            onPiece(rest)
        }

        let end = Self.nanoseconds()
        peak = max(peak, Self.footprint())
        return GenerateReport(
            text: text,
            promptTokens: Int(promptPositions),
            promptMs: Self.milliseconds(from: start, to: promptEnd),
            firstTokenMs: firstTokenMs,
            generatedTokens: generated,
            generateMs: Self.milliseconds(from: promptEnd, to: end),
            stopReason: stop,
            footprintPeak: peak
        )
    }

    // MARK: The prompt

    /// The model's own chat template applied to a system and a user message, ending where the
    /// assistant's answer starts. Nil if the model has no template or it cannot be applied.
    private static func applyTemplate(model: OpaquePointer, system: String, user: String) -> String? {
        guard let template = llama_model_chat_template(model, nil) else { return nil }
        return "system".withCString { systemRole -> String? in
            "user".withCString { userRole -> String? in
                system.withCString { systemText -> String? in
                    user.withCString { userText -> String? in
                        var messages = [
                            llama_chat_message(role: systemRole, content: systemText),
                            llama_chat_message(role: userRole, content: userText),
                        ]
                        let count = messages.count
                        var capacity = 2 * (system.utf8.count + user.utf8.count) + 1024
                        var buffer = [CChar](repeating: 0, count: capacity)
                        var length = llama_chat_apply_template(template, &messages, count, true, &buffer, Int32(capacity))
                        if Int(length) > capacity {
                            capacity = Int(length)
                            buffer = [CChar](repeating: 0, count: capacity)
                            length = llama_chat_apply_template(template, &messages, count, true, &buffer, Int32(capacity))
                        }
                        guard length > 0, Int(length) <= capacity else { return nil }
                        return String(decoding: buffer[0 ..< Int(length)].map { UInt8(bitPattern: $0) }, as: UTF8.self)
                    }
                }
            }
        }
    }

    /// The text as tokens, special tokens in it (the template's) taken as such. Nil on failure.
    private static func tokenize(_ text: String, vocab: OpaquePointer) -> [llama_token]? {
        let size = text.utf8.count
        var tokens = [llama_token](repeating: 0, count: size + 8)
        let capacity = Int32(tokens.count)
        let count = llama_tokenize(vocab, text, Int32(size), &tokens, capacity, true, true)
        guard count > 0 else { return nil }
        return Array(tokens[0 ..< Int(count)])
    }

    /// The bytes of one token's text.
    private static func bytes(of token: llama_token, vocab: OpaquePointer) -> [UInt8] {
        var buffer = [CChar](repeating: 0, count: 64)
        var length = llama_token_to_piece(vocab, token, &buffer, Int32(buffer.count), 0, false)
        if length < 0 {
            buffer = [CChar](repeating: 0, count: Int(-length))
            length = llama_token_to_piece(vocab, token, &buffer, Int32(buffer.count), 0, false)
        }
        guard length > 0, Int(length) <= buffer.count else { return [] }
        return buffer[0 ..< Int(length)].map { UInt8(bitPattern: $0) }
    }

    /// Feeds the prompt to the context, a batch at a time, from position 0. Only the last
    /// token asks for its output.
    private static func evaluate(tokens: [llama_token], context: OpaquePointer, batch: OpaquePointer) throws(ModelError) {
        var index = 0
        while index < tokens.count {
            llama_batch_ext_clear(batch)
            let end = min(index + batchTokens, tokens.count)
            for i in index ..< end {
                let slot = llama_batch_ext_add_token(batch, 0, tokens[i])
                guard slot >= 0 else { throw .decodeFailed }
                var position = Int32(i)
                llama_batch_ext_set_pos(batch, slot, &position)
                if i == tokens.count - 1 { llama_batch_ext_set_output_logits(batch, slot, true) }
            }
            guard llama_process(context, LLAMA_PROCESS_TYPE_DECODE, batch) == 0 else { throw .decodeFailed }
            index = end
        }
    }

    /// Feeds a prompt that holds a picture to the context. Returns the next free position.
    private static func evaluate(image: CGImage, prompt: String, media: OpaquePointer, context: OpaquePointer) throws(ModelError) -> Int32 {
        guard let rgb = ModelImage.rgb(image) else { throw .imageFailed }
        guard let bitmap = mtmd_bitmap_init(UInt32(rgb.width), UInt32(rgb.height), rgb.bytes) else { throw .imageFailed }
        defer { mtmd_bitmap_free(bitmap) }
        guard let chunks = mtmd_input_chunks_init() else { throw .imageFailed }
        defer { mtmd_input_chunks_free(chunks) }
        let status: Int32 = prompt.withCString { text -> Int32 in
            var input = mtmd_input_text(text: text, text_len: strlen(text), add_special: true, parse_special: true)
            var bitmaps: [OpaquePointer?] = [bitmap]
            return mtmd_tokenize(media, chunks, &input, &bitmaps, 1)
        }
        guard status == 0 else { throw .imageFailed }
        var next: Int32 = 0
        guard mtmd_helper_eval_chunks(media, context, chunks, 0, 0, Int32(batchTokens), true, &next) == 0 else {
            throw .imageFailed
        }
        return next
    }

    // MARK: Settings, memory and time

    /// llama.cpp, ggml and mtmd print to the console by default; these three calls, each with a
    /// callback that ignores its arguments, silence all of them.
    private static func silenceLogs() {
        llama_log_set({ _, _, _ in }, nil)
        ggml_log_set({ _, _, _ in }, nil)
        mtmd_helper_log_set({ _, _, _ in }, nil)
    }

    /// The GPU on an iPhone; the Simulator's Metal driver crashes ggml, so it uses the CPU only.
    private static var usesGPU: Bool {
        #if targetEnvironment(simulator)
        return false
        #else
        return true
        #endif
    }

    /// What iOS says the app may still allocate, in bytes; 0 on the Simulator.
    private static func availableMemory() -> UInt64 {
        UInt64(max(0, os_proc_available_memory()))
    }

    /// The app's memory footprint now, in bytes: what iOS counts against the app.
    private static func footprint() -> UInt64 {
        var info = task_vm_info_data_t()
        var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
        let result = withUnsafeMutablePointer(to: &info) { pointer in
            pointer.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
                task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count)
            }
        }
        return result == KERN_SUCCESS ? info.phys_footprint : 0
    }

    private static func nanoseconds() -> UInt64 {
        DispatchTime.now().uptimeNanoseconds
    }

    private static func milliseconds(from start: UInt64, to end: UInt64) -> Double {
        Double(end &- start) / 1_000_000
    }
}
