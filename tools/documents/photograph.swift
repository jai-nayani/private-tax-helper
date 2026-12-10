// T-INT-07: renders a page of a synthetic PDF as a scan or a photo, once for each job in the JSON
// file generate.mjs writes. Run: xcrun swift tools/documents/photograph.swift <jobs.json>
// Any failure prints what failed and exits 1; no job is skipped.

import CoreGraphics
import CoreImage
import CoreImage.CIFilterBuiltins
import Foundation
import ImageIO

struct Fold: Decodable {
    let orientation: String  // "vertical" or "horizontal"
    let position: Double     // from the page's left or top edge, as a fraction of the page
    let strength: Double     // how much darker the crease line is
}

struct Job: Decodable {
    let pdf: String
    let page: Int
    let out: String
    let dpi: Double
    let canvas: [Int]
    let background: [Int]
    let corners: [[Double]]  // top-left, top-right, bottom-right, bottom-left; pixels, origin top left
    let grayscale: Bool
    let blur: Double
    let noise: Double
    let noiseSeed: UInt32?
    let brightness: Double
    let contrast: Double
    let fold: Fold?
    let quality: Double
}

struct Jobs: Decodable {
    let jobs: [Job]
}

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data("photograph.swift: \(message)\n".utf8))
    exit(1)
}

guard let sRGB = CGColorSpace(name: CGColorSpace.sRGB) else { fail("no sRGB colour space") }

/// The page drawn on white at the job's resolution, with the fold's crease multiplied in.
func renderPage(_ job: Job) -> CGImage {
    guard let document = CGPDFDocument(URL(fileURLWithPath: job.pdf) as CFURL) else { fail("cannot open \(job.pdf)") }
    guard let page = document.page(at: job.page) else { fail("\(job.pdf) has no page \(job.page)") }
    let box = page.getBoxRect(.mediaBox)
    let scale = job.dpi / 72
    guard let context = CGContext(
        data: nil,
        width: Int((box.width * scale).rounded()),
        height: Int((box.height * scale).rounded()),
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: sRGB,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { fail("cannot make a bitmap for \(job.pdf)") }
    context.setFillColor(CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1))
    context.fill(CGRect(x: 0, y: 0, width: context.width, height: context.height))
    context.scaleBy(x: scale, y: scale)
    context.translateBy(x: -box.minX, y: -box.minY)
    context.drawPDFPage(page)

    if let fold = job.fold {
        // A band 2% of the page wide: white at its edges, darker by `strength` at the crease line.
        let vertical = fold.orientation == "vertical"
        let band = (vertical ? box.width : box.height) * 0.02
        let crease = vertical ? box.minX + box.width * fold.position : box.maxY - box.height * fold.position
        let dark = 1 - fold.strength
        let colors = [
            CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1),
            CGColor(srgbRed: dark, green: dark, blue: dark, alpha: 1),
            CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1),
        ] as CFArray
        guard let gradient = CGGradient(colorsSpace: sRGB, colors: colors, locations: [0, 0.5, 1]) else { fail("cannot make the fold gradient") }
        let rect = vertical
            ? CGRect(x: crease - band / 2, y: box.minY, width: band, height: box.height)
            : CGRect(x: box.minX, y: crease - band / 2, width: box.width, height: band)
        context.saveGState()
        context.setBlendMode(.multiply)
        context.clip(to: rect)
        context.drawLinearGradient(
            gradient,
            start: vertical ? CGPoint(x: rect.minX, y: rect.midY) : CGPoint(x: rect.midX, y: rect.minY),
            end: vertical ? CGPoint(x: rect.maxX, y: rect.midY) : CGPoint(x: rect.midX, y: rect.maxY),
            options: []
        )
        context.restoreGState()
    }
    guard let image = context.makeImage() else { fail("cannot render \(job.pdf)") }
    return image
}

/// The training generator supplies its own seeded noise. The dev renderer keeps its existing texture.
func seededNoise(width: Int, height: Int, seed: UInt32) -> CIImage {
    var state = seed
    let bytesPerRow = width * 4
    var pixels = Data(repeating: 255, count: bytesPerRow * height)
    pixels.withUnsafeMutableBytes { (buffer: UnsafeMutableRawBufferPointer) in
        let rgba = buffer.bindMemory(to: UInt8.self)
        for i in stride(from: 0, to: rgba.count, by: 4) {
            state = state &* 1_664_525 &+ 1_013_904_223
            let gray = UInt8(truncatingIfNeeded: state >> 24)
            rgba[i] = gray
            rgba[i + 1] = gray
            rgba[i + 2] = gray
        }
    }
    return CIImage(bitmapData: pixels, bytesPerRow: bytesPerRow, size: CGSize(width: width, height: height),
                   format: .RGBA8, colorSpace: sRGB)
}

func photograph(_ job: Job) -> CIImage {
    guard job.canvas.count == 2, job.background.count == 3, job.corners.count == 4, job.corners.allSatisfy({ $0.count == 2 }) else {
        fail("malformed job for \(job.out)")
    }
    let canvas = CGRect(x: 0, y: 0, width: job.canvas[0], height: job.canvas[1])
    // Core Image's origin is the bottom left; the job's corners have theirs at the top left.
    let point = { (i: Int) in CGPoint(x: job.corners[i][0], y: canvas.height - job.corners[i][1]) }
    let perspective = CIFilter.perspectiveTransform()
    perspective.inputImage = CIImage(cgImage: renderPage(job))
    perspective.topLeft = point(0)
    perspective.topRight = point(1)
    perspective.bottomRight = point(2)
    perspective.bottomLeft = point(3)
    guard let placed = perspective.outputImage else { fail("perspective transform failed for \(job.out)") }

    let background = CIImage(color: CIColor(
        red: CGFloat(job.background[0]) / 255,
        green: CGFloat(job.background[1]) / 255,
        blue: CGFloat(job.background[2]) / 255
    )).cropped(to: canvas)
    var image = placed.composited(over: background).cropped(to: canvas)

    let controls = CIFilter.colorControls()
    controls.inputImage = image
    controls.saturation = job.grayscale ? 0 : 1
    controls.brightness = Float(job.brightness)
    controls.contrast = Float(job.contrast)
    guard let adjusted = controls.outputImage else { fail("colour controls failed for \(job.out)") }
    image = adjusted.cropped(to: canvas)

    if job.blur > 0 {
        let blur = CIFilter.gaussianBlur()
        blur.inputImage = image.clampedToExtent()
        blur.radius = Float(job.blur)
        guard let blurred = blur.outputImage else { fail("blur failed for \(job.out)") }
        image = blurred.cropped(to: canvas)
    }

    if job.noise > 0 {
        let random: CIImage
        if let seed = job.noiseSeed {
            random = seededNoise(width: job.canvas[0], height: job.canvas[1], seed: seed)
        } else {
            guard let image = CIFilter.randomGenerator().outputImage else { fail("no noise image for \(job.out)") }
            random = image
        }
        let gray = CIFilter.colorControls()
        gray.inputImage = random.cropped(to: canvas)
        gray.saturation = 0
        let faded = CIFilter.colorMatrix()
        faded.inputImage = gray.outputImage
        faded.aVector = CIVector(x: 0, y: 0, z: 0, w: CGFloat(job.noise))
        guard let noise = faded.outputImage else { fail("noise failed for \(job.out)") }
        image = noise.composited(over: image).cropped(to: canvas)
    }
    return image
}

let arguments = CommandLine.arguments
guard arguments.count == 2 else { fail("usage: photograph.swift <jobs.json>") }
let jobs: [Job]
do {
    jobs = try JSONDecoder().decode(Jobs.self, from: Data(contentsOf: URL(fileURLWithPath: arguments[1]))).jobs
} catch {
    fail("cannot read \(arguments[1]): \(error)")
}

let context = CIContext()
let quality = CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String)
for job in jobs {
    let image = photograph(job)
    guard let jpeg = context.jpegRepresentation(of: image, colorSpace: sRGB, options: [quality: job.quality]) else {
        fail("cannot encode \(job.out)")
    }
    do {
        try jpeg.write(to: URL(fileURLWithPath: job.out), options: .atomic)
    } catch {
        fail("cannot write \(job.out): \(error)")
    }
}
