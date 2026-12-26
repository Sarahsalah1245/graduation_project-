import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:fenak_app/core/app_services.dart';
import 'package:fenak_app/core/auth/identity_services.dart';
import 'package:fenak_app/core/device/device_identity.dart';
import 'package:fenak_app/core/locale/locale_controller.dart';
import 'package:fenak_app/core/media/document_picker.dart';
import 'package:fenak_app/core/media/photo_picker.dart';
import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:fenak_app/core/verification/verification_models.dart';
import 'package:flutter/widgets.dart';

/// One recorded call to the fake API.
class RecordedCall {
  RecordedCall(this.method, this.path, this.body, this.headers, {this.bytes, this.contentType});

  final String method;
  final String path;
  final Map<String, dynamic>? body;
  final Map<String, dynamic> headers;

  /// Raw upload body (profile photo).
  final Uint8List? bytes;
  final String? contentType;

  String get key => '$method $path';
}

typedef FakeReply = (int status, Object? json);
typedef FakeHandler = FutureOr<FakeReply> Function(RecordedCall call);

/// A fake Fenak API behind the real [ApiClient] (dio adapter): screens and ViewModels run unchanged.
/// Replies use the server's real shapes (`{error: {code, message, details}}` for errors).
class FakeBackend implements HttpClientAdapter {
  final Map<String, FakeHandler> handlers = {};
  final List<RecordedCall> calls = [];

  void on(String key, FakeHandler handler) => handlers[key] = handler;

  /// Answers every call to [key] with the same reply.
  void reply(String key, int status, Object? json) => handlers[key] = (_) => (status, json);

  static Map<String, dynamic> error(String code, [String? message, List<Map<String, String>>? details]) => {
    'error': {'code': code, 'message': message ?? 'server message for $code', 'details': ?details},
  };

  List<RecordedCall> callsTo(String key) => calls.where((c) => c.key == key).toList();

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final data = options.data;
    final call = RecordedCall(
      options.method,
      options.path,
      data is Map<String, dynamic> ? data : null,
      Map.of(options.headers),
      bytes: data is Uint8List ? data : null,
      contentType: options.contentType,
    );
    calls.add(call);
    final handler = handlers[call.key];
    final (status, json) = handler == null ? (404, error('NOT_FOUND')) : await handler(call);
    if (json is Uint8List) {
      // A photo download.
      return ResponseBody.fromBytes(
        json,
        status,
        headers: {
          Headers.contentTypeHeader: ['image/jpeg'],
        },
      );
    }
    return ResponseBody.fromString(
      json == null ? '' : jsonEncode(json),
      status,
      headers: {
        Headers.contentTypeHeader: ['application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

/// Synthetic accounts only (no real people).
abstract final class Fixtures {
  static Map<String, dynamic> tokens([String n = '1']) => {
    'accessToken': 'access-$n',
    'refreshToken': 'refresh-token-number-$n-0000000000',
    'expiresIn': 900,
  };

  static Map<String, dynamic> customer({int vehicles = 1, String language = 'ar'}) => {
    'id': '00000000-0000-4000-8000-000000000001',
    'role': 'customer',
    'firstName': 'Test',
    'lastName': 'Customer',
    'phone': '+201000000999',
    'language': language,
    'hasPhoto': false,
    'photoUrl': null,
    'vehicleCount': vehicles,
  };

  static Map<String, dynamic> mechanic(String status, {String? reason}) => {
    'id': '00000000-0000-4000-8000-000000000002',
    'role': 'mechanic',
    'firstName': 'Test',
    'lastName': 'Mechanic',
    'phone': '+201000000998',
    'language': 'ar',
    'hasPhoto': false,
    'photoUrl': null,
    'verificationStatus': status,
    'rejectionReason': reason,
  };

  static Map<String, dynamic> vehicle(String id, String make, String model, int year, {bool isDefault = false}) => {
    'id': id,
    'make': make,
    'model': model,
    'year': year,
    'isDefault': isDefault,
    'createdAt': '2026-12-15T10:00:00.000Z',
  };

  static Map<String, dynamic> vehicles(List<Map<String, dynamic>> list) => {'vehicles': list, 'maxVehicles': 5};

  /// A slice of the server's fixed list (`config/vehicle-catalogue.ts`).
  static Map<String, dynamic> catalogue() => {
    'makes': [
      {
        'make': 'Toyota',
        'models': ['Corolla', 'Yaris', 'Camry'],
      },
      {
        'make': 'Kia',
        'models': ['Rio', 'Cerato', 'Sportage'],
      },
      {
        'make': 'Hyundai',
        'models': ['Elantra', 'Accent'],
      },
    ],
    'yearMin': 1990,
    'yearMax': 2027,
    'maxVehicles': 5,
  };

  static Map<String, dynamic> privacy() => {
    'currentNoticeVersion': '2026-12-v1',
    'reconsentRequired': false,
    'consents': [
      {
        'purpose': 'registration',
        'noticeVersion': '2026-12-v1',
        'language': 'ar',
        'acceptedAt': '2026-12-13T10:00:00.000Z',
      },
    ],
  };
}

/// Returns [next] instead of opening the camera or the gallery.
class FakePhotoPicker implements PhotoPicker {
  Uint8List? next;
  final List<PhotoSourceKind> asked = [];

  @override
  Future<Uint8List?> pick(PhotoSourceKind source) async {
    asked.add(source);
    return next;
  }
}

/// Gives back synthetic bytes for each document photo (null = the mechanic cancelled the camera).
class FakeDocumentPicker implements DocumentPicker {
  bool cancel = false;
  final List<(DocType, bool)> asked = [];

  @override
  Future<Uint8List?> take(DocType type, {bool fromGallery = false}) async {
    asked.add((type, fromGallery));
    if (cancel) return null;
    // A JPEG start marker followed by a per-type byte, so uploads are distinguishable.
    return Uint8List.fromList([0xff, 0xd8, 0xff, 0xe0, type.index, 0xff, 0xd9]);
  }

  /// What [pickPdf] gives back: a small synthetic PDF unless a test sets other bytes, or [pdfTooLarge].
  Uint8List? pdf = Uint8List.fromList('%PDF-1.4\n% synthetic workshop letter\n%%EOF\n'.codeUnits);
  bool pdfTooLarge = false;
  int pdfAsked = 0;

  @override
  Future<Uint8List?> pickPdf() async {
    pdfAsked++;
    if (cancel) return null;
    if (pdfTooLarge) throw const DocumentTooLarge();
    return pdf;
  }
}

/// Services wired to [backend] and an in-memory store.
AppServices fakeServices(
  FakeBackend backend, {
  Map<String, String>? stored,
  Locale locale = LocaleController.arabic,
  PhotoPicker? photos,
  DocumentPicker? documents,
}) {
  final store = MemoryKeyValueStore(stored);
  return AppServices.create(
    store: store,
    identity: const DeviceIdentity(deviceId: 'testdevice0001', appVersion: '1.0.0'),
    locale: LocaleController(locale, store),
    baseUrl: 'http://fenak.test',
    adapter: backend,
    otp: DevOtpService(),
    google: DevGoogleSignInService('testdevice0001'),
    photos: photos ?? FakePhotoPicker(),
    documents: documents ?? FakeDocumentPicker(),
  );
}
