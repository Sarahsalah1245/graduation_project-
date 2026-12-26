import 'dart:typed_data';

import 'package:file_picker/file_picker.dart';
import 'package:image_picker/image_picker.dart';

import '../verification/verification_models.dart';

/// The server's limit for one verification document (backend `business.verification.maxFileBytes`).
const int maxDocumentBytes = 10 * 1024 * 1024;

/// The chosen PDF is larger than [maxDocumentBytes]; it is not read into memory or sent.
class DocumentTooLarge implements Exception {
  const DocumentTooLarge();
}

/// Takes the photo of one verification document (M-02). Unlike profile photos, documents are sent as
/// taken: no resizing or re-compression, so the server's checks see the original (SEC-15, IMP-25).
abstract class DocumentPicker {
  /// Null when the user cancelled. [fromGallery] is honoured only for documents that are not camera-only.
  Future<Uint8List?> take(DocType type, {bool fromGallery = false});

  /// Lets the mechanic choose a PDF file for the experience proof (IMP-25). Null when cancelled;
  /// throws [DocumentTooLarge] for a file over [maxDocumentBytes].
  Future<Uint8List?> pickPdf();
}

class DeviceDocumentPicker implements DocumentPicker {
  final ImagePicker _picker = ImagePicker();

  @override
  Future<Uint8List?> take(DocType type, {bool fromGallery = false}) async {
    final gallery = fromGallery && !type.cameraOnly;
    final file = await _picker.pickImage(
      source: gallery ? ImageSource.gallery : ImageSource.camera,
      preferredCameraDevice: type == DocType.selfie ? CameraDevice.front : CameraDevice.rear,
      requestFullMetadata: false,
    );
    return file?.readAsBytes();
  }

  @override
  Future<Uint8List?> pickPdf() async {
    final file = await FilePicker.pickFile(type: FileType.custom, allowedExtensions: const ['pdf']);
    if (file == null) return null;
    final size = await file.length();
    if (size != null && size > maxDocumentBytes) throw const DocumentTooLarge();
    return file.readAsBytes();
  }
}
