// T-MOB-05c (D-130): an explicit Simulator run exports text from generated documents.
#if DEBUG
import CryptoKit
import Foundation
import Testing
@testable import PrivateTaxHelper

@Suite("TrainingTextTests")
struct TrainingTextTests {
    private struct Manifest: Decodable {
        struct Entry: Decodable {
            let id: String
            let kind: String
            let file: String
            let sha256: String
            let layout: String?
            let pages: Int?
            let source: String?
        }

        let generator: String
        let split: String
        let count: Int
        let documents: [Entry]
        let sources: [Entry]?
    }

    private struct Row: Encodable {
        let document: String
        let kind: String
        let layout: String
        let page: Int
        let source: String
        let pageSize: [Double]
        let words: [GateRun.WordRecord]
        let text: String
    }

    @Test @MainActor func exportsEachSyntheticPage() async throws {
        let value = ProcessInfo.processInfo.environment["TRAINING_TEXT_DIR"]
        let path = try #require(value.flatMap { $0.isEmpty ? nil : $0 }, "Set TRAINING_TEXT_DIR to the generated training or validation folder.")
        let folder = URL(fileURLWithPath: path, isDirectory: true).resolvingSymlinksInPath()
        let manifest = try JSONDecoder().decode(
            Manifest.self, from: Data(contentsOf: folder.appending(path: "manifest.json"))
        )
        try #require(manifest.generator == "tools/documents/generate.mjs", "Expected the synthetic document generator.")
        try #require(["train", "validation"].contains(manifest.split), "Expected a train or validation manifest.")
        try #require(manifest.count > 0 && manifest.count == manifest.documents.count, "The manifest's document count differs.")

        let reader = DocumentReader()
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        var jsonl = Data()
        for entry in manifest.documents {
            let source = entry.source.flatMap { id in (manifest.sources ?? []).first { $0.id == id } }
            let layout = try #require(entry.layout ?? source?.layout, "\(entry.id): no layout.")
            let expectedPages = try #require(entry.kind == "pdf" ? entry.pages : 1, "\(entry.id): no page count.")
            let file = folder.appending(path: entry.file).resolvingSymlinksInPath()
            try #require(file.path.hasPrefix(folder.path + "/"), "\(entry.id): file outside TRAINING_TEXT_DIR.")
            let bytes = try Data(contentsOf: file)
            let sha256 = SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
            try #require(sha256 == entry.sha256, "\(entry.id): file checksum differs.")
            let document = await reader.read(name: file.lastPathComponent, data: bytes)
            try #require(document.refusal == nil, "\(entry.id) was refused: \(document.refusal?.rawValue ?? "").")
            try #require(document.pages.count == expectedPages, "\(entry.id): page count differs.")
            for readPage in document.pages {
                let page = readPage.text
                let fields = GateRun.pageFields(page)
                let text = try #require(GateRun.pageText(page.words, layout: "lines-gaps-level"))
                jsonl.append(try encoder.encode(Row(
                    document: entry.id, kind: entry.kind, layout: layout, page: page.page,
                    source: fields.source, pageSize: fields.pageSize, words: fields.words, text: text
                )))
                jsonl.append(10)
            }
        }
        try jsonl.write(to: folder.appending(path: "page-text.jsonl"), options: .atomic)
    }
}
#endif
