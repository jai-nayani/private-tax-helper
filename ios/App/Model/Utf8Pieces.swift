// T-MOB-05a (D-128): puts the bytes of a model's tokens back into text. A token can end inside a
// character, so the bytes of an unfinished character are held back until the rest arrives. Not
// reviewed or endorsed by the IRS.

struct Utf8Pieces {
    private var pending: [UInt8] = []

    /// Adds bytes and returns the text of the longest prefix of everything held that is complete
    /// UTF-8. The bytes of an unfinished character at the end stay held.
    mutating func append(_ bytes: [UInt8]) -> String {
        pending.append(contentsOf: bytes)
        let end = pending.count - Self.unfinishedTail(pending)
        guard end > 0 else { return "" }
        let text = String(decoding: pending[0 ..< end], as: UTF8.self)
        pending.removeFirst(end)
        return text
    }

    /// Returns what is still held, with a replacement character for anything that is not valid
    /// UTF-8, and holds nothing afterwards.
    mutating func finish() -> String {
        let text = String(decoding: pending, as: UTF8.self)
        pending.removeAll()
        return text
    }

    /// How many bytes at the end begin a character that is not complete yet: 0 when the end is
    /// ASCII, a finished character, or bytes that no later byte can complete.
    private static func unfinishedTail(_ bytes: [UInt8]) -> Int {
        var distance = 1
        while distance <= min(3, bytes.count) {
            let byte = bytes[bytes.count - distance]
            // A continuation byte is 10xxxxxx; anything else starts a character.
            if byte & 0b1100_0000 != 0b1000_0000 {
                let length: Int
                switch byte {
                case 0xC2 ... 0xDF: length = 2
                case 0xE0 ... 0xEF: length = 3
                case 0xF0 ... 0xF4: length = 4
                default: length = 1
                }
                return length > distance ? distance : 0
            }
            distance += 1
        }
        return 0
    }
}
