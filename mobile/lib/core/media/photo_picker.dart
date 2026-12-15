import 'dart:typed_data';

import 'package:image_picker/image_picker.dart';

enum PhotoSourceKind { camera, gallery }

/// Picks a profile photo (US-005 AC2). The phone shrinks and compresses it first (the server accepts up to
/// 5 MB and re-encodes to at most 1024 px without metadata, SEC-15).
abstract class PhotoPicker {
  /// Null when the user cancelled.
  Future<Uint8List?> pick(PhotoSourceKind source);
}

class DevicePhotoPicker implements PhotoPicker {
  final ImagePicker _picker = ImagePicker();

  @override
  Future<Uint8List?> pick(PhotoSourceKind source) async {
    final file = await _picker.pickImage(
      source: source == PhotoSourceKind.camera ? ImageSource.camera : ImageSource.gallery,
      maxWidth: 1024,
      maxHeight: 1024,
      imageQuality: 85,
      requestFullMetadata: false,
    );
    return file?.readAsBytes();
  }
}

/// The type the server sniffs anyway (JPEG, PNG or WebP); sent as the upload's content type.
String imageContentType(Uint8List b) {
  if (b.length >= 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4e && b[3] == 0x47) return 'image/png';
  if (b.length >= 12 && b[0] == 0x52 && b[1] == 0x49 && b[2] == 0x46 && b[3] == 0x46 && b[8] == 0x57 && b[9] == 0x45) {
    return 'image/webp';
  }
  return 'image/jpeg';
}
