// T-MOB-05a (D-128): the smoke run that a Debug build does on the owner's iPhone with -model-smoke,
// run here on the Simulator with the model files in ios/models: it must finish without an error
// and its result must be JSON. Needs the model files, so ios:test skips it and
// `corepack pnpm ios:model-test` runs it; a missing file is a failure. Synthetic data only. Debug
// builds only. Not reviewed or endorsed by the IRS.
#if DEBUG
import Foundation
import Testing
@testable import PrivateTaxHelper

@Suite("ModelSmokeTests")
struct ModelSmokeTests {
    private static let root = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()

    @Test func theSmokeRunFinishesWithBothAnswersAndEncodesAsJSON() async throws {
        let folder = Self.root.appending(path: "ios/models")
        let catalog = try ModelCatalog.decode(Data(contentsOf: folder.appending(path: "models.json")))
        let installed = catalog.installed(in: folder)
        let hasQwen = installed.contains(where: { $0.entry.id == "qwen3.5-0.8b" })
        try #require(hasQwen, "ios/models must hold qwen3.5-0.8b (node ios/scripts/fetch-models.mjs qwen3.5-0.8b)")

        let result = await withModelLock { await ModelSmoke.run(catalog: catalog, folder: folder) }

        #expect(result.error == nil)
        #expect(result.modelID == "qwen3.5-0.8b")
        #expect(result.load != nil)
        #expect(result.explain != nil)
        #expect(result.read != nil, "qwen3.5-0.8b has an image encoder")
        #expect(!result.device.isEmpty)
        #expect(!result.iOS.isEmpty)
        #expect(result.explain?.text.isEmpty == false)

        let json = try JSONEncoder().encode(result)
        let decoded = try JSONDecoder().decode(ModelSmoke.Result.self, from: json)
        #expect(decoded.modelID == result.modelID)
        #expect(decoded.explain == result.explain)
        #expect(decoded.read == result.read)
        #expect(decoded.load == result.load)
    }

    // T-MOB-06: the app's own reading call, with the prompt of packages/reading/src/prompts.mjs
    // (READ_SYSTEM and readUserTemplate("W-2"), copied here) on a hand-made page.
    private static let readSystem = "You read one page of a tax form. You are given the text found on the page, one line of text for each line of the page, with \" | \" between parts of a line that are far apart, and sometimes a picture of the page. Find the amounts printed in the boxes listed and answer with one JSON object only, with no other text. Copy each amount exactly as printed, without the dollar sign or commas, for example 1234.56. Use null for a box that is empty or that you cannot find. Never calculate or guess an amount."
    private static let readW2 = "Form: W-2\nBoxes:\n- box1: 1 Wages, tips, other compensation\n- box2: 2 Federal income tax withheld\n- box3: 3 Social security wages\n- box4: 4 Social security tax withheld\n- box5: 5 Medicare wages and tips\n- box6: 6 Medicare tax withheld\n- box10: 10 Dependent care benefits\n- box11: 11 Nonqualified plans\n- box12: Box 12, a list of {\"code\": ..., \"amount\": ...}, or [] when empty\n\nText on the page:\n{{TEXT}}\n\nAnswer with this JSON: {\"box1\": ..., \"box2\": ..., \"box3\": ..., \"box4\": ..., \"box5\": ..., \"box6\": ..., \"box10\": ..., \"box11\": ..., \"box12\": [...]}"

    @Test func theAppReadsAPageWithItsModelAndAnswersWithOneObject() async throws {
        let folder = Self.root.appending(path: "ios/models")
        let catalog = try ModelCatalog.decode(Data(contentsOf: folder.appending(path: "models.json")))
        let installed = catalog.installed(in: folder)
        try #require(installed.contains { $0.entry.id == ModelReader.modelID && $0.readingAdapter != nil }, "ios/models must hold the model and its reading adapter")

        var words = ["1", "Wages,", "tips,", "other", "compensation"].enumerated().map { index, text in
            Word(text: text, box: CGRect(x: 50 + index * 80, y: 700, width: 70, height: 10), confidence: 1)
        }
        words.append(Word(text: "1234.56", box: CGRect(x: 100, y: 680, width: 50, height: 10), confidence: 1))
        let page = words

        let reader = ModelReader(catalog: { () throws(ModelError) -> ModelCatalog in catalog }, folder: folder)
        let report = try await withModelLock {
            let report = try await reader.read(words: page, system: Self.readSystem, user: Self.readW2, maxTokens: 200, layout: "lines-gaps-level")
            await reader.unload()
            return report
        }

        #expect(report.stopReason == .endOfAnswer)
        let text = report.text
        let start = try #require(text.firstIndex(of: "{"))
        let end = try #require(text.lastIndex(of: "}"))
        #expect(try JSONSerialization.jsonObject(with: Data(text[start ... end].utf8)) is [String: Any])
    }
}
#endif
