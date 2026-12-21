// T-MOB-06: what the reader refuses before any model is loaded. No model file is needed.
import CoreGraphics
import Foundation
import Testing
@testable import PrivateTaxHelper

struct ModelReaderTests {
    private static let words = [Word(text: "1234.56", box: CGRect(x: 10, y: 10, width: 50, height: 10), confidence: 1)]

    /// The catalog the app is built with, read from the repository.
    private static func catalog() throws -> ModelCatalog {
        let url = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appending(path: "ios/models/models.json")
        return try ModelCatalog.decode(Data(contentsOf: url))
    }

    private func read(_ reader: ModelReader, layout: String) async -> ModelError? {
        do {
            _ = try await reader.read(words: Self.words, system: "s", user: "{{TEXT}}", maxTokens: 10, layout: layout)
            return nil
        } catch {
            return error
        }
    }

    /// The catalog closure throws: a refused layout must not even reach it.
    @Test func refusesAnUnknownLayoutBeforeLoading() async {
        let reader = ModelReader(catalog: { () throws(ModelError) -> ModelCatalog in throw .catalogBad }, folder: nil)
        #expect(await read(reader, layout: "columns") == .badRequest)
    }

    @Test func saysThatNoModelIsThere() async throws {
        let empty = FileManager.default.temporaryDirectory.appending(path: "no-models-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: empty, withIntermediateDirectories: true)
        let catalog = try Self.catalog()
        let reader = ModelReader(catalog: { () throws(ModelError) -> ModelCatalog in catalog }, folder: empty)
        // No file of the model is in the folder, so it is not installed.
        #expect(await read(reader, layout: "lines-gaps-level") == .notBundled)
        await reader.unload()
    }

    @Test func passesOnACatalogThatCannotBeRead() async {
        let reader = ModelReader(catalog: { () throws(ModelError) -> ModelCatalog in throw .catalogBad }, folder: FileManager.default.temporaryDirectory)
        #expect(await read(reader, layout: "lines") == .catalogBad)
    }
}
