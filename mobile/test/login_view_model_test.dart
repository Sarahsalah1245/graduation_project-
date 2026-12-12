import 'package:fenak_app/features/auth/login_view_model.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('LoginViewModel (G-05 client validation)', () {
    test('empty form reports both required errors', () {
      final vm = LoginViewModel();
      expect(vm.validate(), isFalse);
      expect(vm.phoneError, LoginFieldError.phoneRequired);
      expect(vm.passwordError, LoginFieldError.passwordRequired);
    });

    test('rejects numbers that are not Egyptian mobiles', () {
      final vm = LoginViewModel()..setPassword('x');
      for (final bad in ['0101234567', '01312345678', '+201012345678', '0201234567a']) {
        vm.setPhone(bad);
        expect(vm.validate(), isFalse, reason: bad);
        expect(vm.phoneError, LoginFieldError.phoneInvalid, reason: bad);
      }
    });

    test('accepts 010/011/012/015 numbers, with spaces or Arabic-Indic digits', () {
      final vm = LoginViewModel()..setPassword('secret');
      for (final ok in ['01012345678', '011 1234 5678', '012-1234-5678', '٠١٥١٢٣٤٥٦٧٨']) {
        vm.setPhone(ok);
        expect(vm.validate(), isTrue, reason: ok);
      }
    });

    test('typing clears the field error', () {
      final vm = LoginViewModel()..validate();
      vm.setPhone('0');
      vm.setPassword('a');
      expect(vm.phoneError, isNull);
      expect(vm.passwordError, isNull);
    });

    test('password visibility toggles', () {
      final vm = LoginViewModel();
      expect(vm.obscurePassword, isTrue);
      vm.togglePasswordVisibility();
      expect(vm.obscurePassword, isFalse);
    });
  });
}
