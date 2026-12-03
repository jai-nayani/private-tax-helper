// T-INT-07: renders a PDF page as a photo or scan (a Swift script).
// Uses Foundation, CoreGraphics, CoreImage (with CIFilterBuiltins), ImageIO, UniformTypeIdentifiers.
// Top-level script code. Reads jobs JSON from first argument, processes each job.
// On any failure, prints what failed to stderr and exits with code 1.

import Foundation
import CoreGraphics
import CoreImage
import CoreImage.CIFilterBuiltins
import ImageIO
import UniformTypeIdentifiers

struct Job: Codable {
    let pdf: String
    let page: Int
    let out: String
    let dpi: Double
    let canvas: [Int]
    let background: [Int]
    let corners: [[Int]]
    let grayscale: Bool
    let blur: Double
    let noise: Double
    let brightness: Double
    let contrast: Double
    let fold: Fold?
    let quality: Double
}

struct Fold: Codable {
    let orientation: String // "vertical" or "horizontal"
    let position: Double    // 0.3 to 0.7
    let strength: Double    // 0.1 to 0.3
}

struct JobsFile: Codable {
    let jobs: [Job]
}

func fatalError(_ message: String) -> Never {
    FileHandle.standardError.write("\(message)\n".data(using: .utf8)!)
    exit(1)
}

guard CommandLine.arguments.count == 2 else {
    fatalError("usage: photograph.swift <jobs.json>")
}

let jobsURL = URL(fileURLWithPath: CommandLine.arguments[1])
let data: Data
do {
    data = try Data(contentsOf: jobsURL)
} catch {
    fatalError("failed to read jobs file: \(error)")
}

let jobsFile: JobsFile
do {
    jobsFile = try JSONDecoder().decode(JobsFile.self, from: data)
} catch {
    fatalError("failed to parse jobs JSON: \(error)")
}

let context = CIContext(options: [.useSoftwareRenderer: false])

for job in jobsFile.jobs {
    // Open the PDF
    let pdfURL = URL(fileURLWithPath: job.pdf)
    guard let pdfDoc = CGPDFDocument(pdfURL as CFURL) else {
        fatalError("failed to open PDF: \(job.pdf)")
    }
    guard job.page > 0 && job.page <= pdfDoc.numberOfPages else {
        fatalError("page \(job.page) out of range (1..\(pdfDoc.numberOfPages))")
    }
    guard let pdfPage = pdfDoc.page(at: job.page) else {
        fatalError("failed to get page \(job.page)")
    }

    // Page rectangle in PDF points (72 dpi)
    let pageRect = pdfPage.getBoxRect(.mediaBox)
    let pageWidth = pageRect.width
    let pageHeight = pageRect.height

    // Scale from PDF points (72 dpi) to target dpi
    let scale = job.dpi / 72.0
    let renderWidth = Int(pageWidth * scale)
    let renderHeight = Int(pageHeight * scale)

    // Create a bitmap context to render the PDF page
    let colorSpace = CGColorSpaceCreateDeviceRGB()
    guard let bitmapContext = CGContext(
        data: nil,
        width: renderWidth,
        height: renderHeight,
        bitsPerComponent: 8,
        bytesPerRow: renderWidth * 4,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else {
        fatalError("failed to create bitmap context")
    }

    // Fill white
    bitmapContext.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
    bitmapContext.fill(CGRect(x: 0, y: 0, width: renderWidth, height: renderHeight))

    // Flip coordinate system: PDF origin is bottom-left, CoreGraphics context origin is bottom-left
    // But we want to render at the correct scale
    bitmapContext.scaleBy(x: scale, y: scale)
    bitmapContext.drawPDFPage(pdfPage)

    guard let cgImage = bitmapContext.makeImage() else {
        fatalError("failed to create CGImage from PDF page")
    }

    // Convert to CIImage
    var image = CIImage(cgImage: cgImage)

    // If there's a fold, multiply in a darker band
    if let fold = job.fold {
        let bandWidth = min(pageWidth, pageHeight) * scale * 0.02 // 2% of page
        let creasePosition = fold.orientation == "vertical"
            ? pageWidth * scale * fold.position
            : pageHeight * scale * fold.position

        // Create a gradient mask for the fold
        let filter = CIFilter.linearGradient()
        filter.point0 = fold.orientation == "vertical"
            ? CGPoint(x: creasePosition - bandWidth / 2, y: 0)
            : CGPoint(x: 0, y: creasePosition - bandWidth / 2)
        filter.point1 = fold.orientation == "vertical"
            ? CGPoint(x: creasePosition + bandWidth / 2, y: 0)
            : CGPoint(x: 0, y: creasePosition + bandWidth / 2)
        filter.color0 = CIColor(red: 1, green: 1, blue: 1, alpha: 1)
        filter.color1 = CIColor(red: 1 - CGFloat(fold.strength), green: 1 - CGFloat(fold.strength), blue: 1 - CGFloat(fold.strength), alpha: 1)

        // Actually, we need a blend: multiply the image by a gradient that darkens at the crease
        // Let's create a mask image and use CIFilter.blendWithMask
        let gradientImage = filter.outputImage!.cropped(to: CGRect(x: 0, y: 0, width: renderWidth, height: renderHeight))

        // Blend: original * gradient (darker at crease)
        let blend = CIFilter.blendWithMask()
        blend.inputImage = image
        blend.backgroundImage = image.applyingFilter("CIColorControls", parameters: [
            kCIInputBrightnessKey: -CGFloat(fold.strength),
            kCIInputContrastKey: 1.0,
            kCIInputSaturationKey: 1.0
        ])
        blend.maskImage = gradientImage
        image = blend.outputImage!
    }

    // Create background color image
    let bgColor = CIColor(
        red: CGFloat(job.background[0]) / 255.0,
        green: CGFloat(job.background[1]) / 255.0,
        blue: CGFloat(job.background[2]) / 255.0,
        alpha: 1
    )
    let bgImage = CIImage(color: bgColor).cropped(to: CGRect(x: 0, y: 0, width: job.canvas[0], height: job.canvas[1]))

    // Perspective transform: map the page onto the corners
    // Core Image origin is bottom-left, corners are given in top-left origin (y down)
    // Convert corners: y = canvasHeight - y
    let canvasH = CGFloat(job.canvas[1])
    let transformedCorners = job.corners.map { corner -> CGPoint in
        return CGPoint(x: CGFloat(corner[0]), y: canvasH - CGFloat(corner[1]))
    }

    let perspective = CIFilter.perspectiveTransform()
    perspective.inputImage = image
    perspective.topLeft = transformedCorners[0]
    perspective.topRight = transformedCorners[1]
    perspective.bottomRight = transformedCorners[2]
    perspective.bottomLeft = transformedCorners[3]

    guard let perspectiveOutput = perspective.outputImage else {
        fatalError("perspective transform failed")
    }

    // Composite over background
    let composite = CIFilter.sourceOverCompositing()
    composite.inputImage = perspectiveOutput
    composite.backgroundImage = bgImage
    guard let compositeOutput = composite.outputImage else {
        fatalError("source over compositing failed")
    }
    image = compositeOutput.cropped(to: CGRect(x: 0, y: 0, width: job.canvas[0], height: job.canvas[1]))

    // Color controls
    let colorControls = CIFilter.colorControls()
    colorControls.inputImage = image
    colorControls.saturation = job.grayscale ? 0 : 1
    colorControls.brightness = Float(job.brightness)
    colorControls.contrast = Float(job.contrast)
    guard let colorOutput = colorControls.outputImage else {
        fatalError("color controls failed")
    }
    image = colorOutput

    // Gaussian blur
    if job.blur > 0 {
        let blur = CIFilter.gaussianBlur()
        blur.inputImage = image
        blur.radius = Float(job.blur)
        // Clamp to extent to avoid edge artifacts
        let clamp = CIFilter.affineClamp()
        clamp.inputImage = image
        let clamped = clamp.outputImage!
        blur.inputImage = clamped
        guard let blurOutput = blur.outputImage else {
            fatalError("gaussian blur failed")
        }
        // Crop back to canvas
        image = blurOutput.cropped(to: CGRect(x: 0, y: 0, width: job.canvas[0], height: job.canvas[1]))
    }

    // Noise
    if job.noise > 0 {
        let random = CIFilter.randomGenerator()
        guard let noiseImage = random.outputImage else {
            fatalError("random generator failed")
        }
        // Scale noise to canvas
        let noiseScaled = noiseImage
            .cropped(to: CGRect(x: 0, y: 0, width: job.canvas[0], height: job.canvas[1]))
            .applyingFilter("CIColorControls", parameters: [
                kCIInputBrightnessKey: 0,
                kCIInputContrastKey: 1,
                kCIInputSaturationKey: 0
            ])

        // Blend noise at opacity
        let blend = CIFilter.sourceOverCompositing()
        blend.inputImage = noiseScaled.applyingFilter("CIColorMatrix", parameters: [
            "inputRVector": CIVector(x: 1, y: 0, z: 0, w: 0),
            "inputGVector": CIVector(x: 0, y: 1, z: 0, w: 0),
            "inputBVector": CIVector(x: 0, y: 0, z: 1, w: 0),
            "inputAVector": CIVector(x: 0, y: 0, z: 0, w: Float(job.noise)),
            "inputBiasVector": CIVector(x: 0, y: 0, z: 0, w: 0)
        ])
        blend.backgroundImage = image
        guard let noiseOutput = blend.outputImage else {
            fatalError("noise blend failed")
        }
        image = noiseOutput
    }

    // Write JPEG
    let outURL = URL(fileURLWithPath: job.out)
    do {
        let jpegData = context.jpegRepresentation(
            of: image,
            colorSpace: colorSpace,
            options: [kCGImageDestinationLossyCompressionQuality as CIImageRepresentationOption: job.quality]
        )
        guard let jpegData = jpegData else {
            fatalError("jpeg representation returned nil")
        }
        try jpegData.write(to: outURL, options: .atomic)
    } catch {
        fatalError("failed to write JPEG: \(error)")
    }
}
