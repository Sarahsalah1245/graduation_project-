import 'dart:typed_data';

import 'package:image_picker/image_picker.dart';

import '../verification/verification_models.dart';

/// Takes the photo of one verification document (M-02). Unlike profile photos, documents are sent as
/// taken: no resizing or re-compression, so the server's checks see the original (SEC-15, IMP-25).
abstract class DocumentPicker {
  /// Null when the user cancelled. [fromGallery] is honoured only for the experience proof (RC-04).
  Future<Uint8List?> take(DocType type, {bool fromGallery = false});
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
}
