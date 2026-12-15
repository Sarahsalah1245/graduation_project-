import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' show DateFormat;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_exception.dart';
import '../../core/app_services.dart';
import '../../core/auth/auth_models.dart';
import '../../core/auth/session_controller.dart';
import '../../core/locale/locale_controller.dart';
import '../../core/media/photo_picker.dart';
import '../../core/routing/routes.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/validation/validators.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../auth/auth_widgets.dart';

/// C-17 (customer) / M-10 (mechanic) Profile and settings, no Figma frame.
/// Shows the own profile (`GET /v1/me`), edits the name (`PATCH /v1/me`), switches the language on the
/// device and in the profile, lists the accepted privacy notices (`GET /v1/me/privacy`) and logs out
/// (`POST /v1/auth/logout`). S3: profile photo (`PUT` / `DELETE /v1/me/photo`), phone change
/// (`POST /v1/me/phone`) and, for customers, the way to C-15 My cars.
class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  PrivacyInfo? _privacy;
  bool _privacyFailed = false;
  bool _photoBusy = false;

  @override
  void initState() {
    super.initState();
    _loadPrivacy();
  }

  Future<void> _loadPrivacy() async {
    try {
      final p = await context.read<AppServices>().auth.privacy();
      if (mounted) setState(() => _privacy = p);
    } on ApiException {
      if (mounted) setState(() => _privacyFailed = true);
    }
  }

  void _snack(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _setLanguage(Locale locale) async {
    final services = context.read<AppServices>();
    final l10n = AppLocalizations.of(context);
    services.locale.setLocale(locale);
    try {
      services.session.replaceProfile(await services.auth.updateMe(language: locale.languageCode));
    } on ApiException catch (e) {
      if (mounted) _snack(errorText(l10n, e));
    }
  }

  Future<void> _editName(Profile p) async {
    final services = context.read<AppServices>();
    final updated = await showDialog<Profile>(
      context: context,
      builder: (_) => _EditNameDialog(profile: p, services: services),
    );
    if (updated != null && mounted) {
      services.session.replaceProfile(updated);
      _snack(AppLocalizations.of(context).saved);
    }
  }

  Future<void> _photo(Profile p) async {
    final l10n = AppLocalizations.of(context);
    final services = context.read<AppServices>();
    final choice = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              key: const Key('photo-camera'),
              leading: const Icon(Icons.photo_camera_outlined),
              title: Text(l10n.photoFromCamera),
              onTap: () => Navigator.of(ctx).pop('camera'),
            ),
            ListTile(
              key: const Key('photo-gallery'),
              leading: const Icon(Icons.photo_library_outlined),
              title: Text(l10n.photoFromGallery),
              onTap: () => Navigator.of(ctx).pop('gallery'),
            ),
            if (p.photoUrl != null)
              ListTile(
                key: const Key('photo-remove'),
                leading: const Icon(Icons.delete_outline_rounded, color: FenakColors.emergency),
                title: Text(l10n.photoRemove, style: const TextStyle(color: FenakColors.emergency)),
                onTap: () => Navigator.of(ctx).pop('remove'),
              ),
          ],
        ),
      ),
    );
    if (choice == null || !mounted) return;
    try {
      if (choice == 'remove') {
        setState(() => _photoBusy = true);
        await services.auth.removePhoto();
        await services.session.reloadProfile();
        if (mounted) _snack(l10n.photoRemoved);
        return;
      }
      final bytes = await services.photos.pick(choice == 'camera' ? PhotoSourceKind.camera : PhotoSourceKind.gallery);
      if (bytes == null || !mounted) return;
      setState(() => _photoBusy = true);
      await services.auth.uploadPhoto(bytes);
      await services.session.reloadProfile();
      if (mounted) _snack(l10n.photoUpdated);
    } on ApiException catch (e) {
      // The previous photo stays (TC-PRF-004); the server message says why.
      if (mounted) _snack(errorText(l10n, e));
    } on PlatformException {
      if (mounted) _snack(l10n.permissionDenied);
    } finally {
      if (mounted) setState(() => _photoBusy = false);
    }
  }

  Future<void> _logout() async {
    final l10n = AppLocalizations.of(context);
    final ok = await showFenakConfirmation(
      context,
      title: l10n.logoutConfirmTitle,
      body: l10n.logoutConfirmBody,
      confirmLabel: l10n.logout,
      cancelLabel: l10n.cancel,
    );
    if (ok && mounted) await context.read<AppServices>().session.logout();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final session = context.watch<SessionController>();
    final locale = context.watch<LocaleController>();
    final p = session.profile;
    if (p == null) return LoadingView(label: l10n.loadingLabel);
    final dateFormat = DateFormat.yMMMd(locale.code);

    return ListView(
      padding: const EdgeInsets.all(FenakSpacing.lg),
      children: [
        Semantics(header: true, child: Text(l10n.accountTitle, style: text.headlineSmall)),
        const SizedBox(height: FenakSpacing.lg),
        FenakCard(
          child: Row(
            children: [
              _ProfileAvatar(
                key: const Key('account-avatar'),
                profile: p,
                busy: _photoBusy,
                onTap: _photoBusy ? null : () => _photo(p),
              ),
              const SizedBox(width: FenakSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${p.firstName} ${p.lastName}', key: const Key('account-name'), style: text.titleMedium),
                    if (p.phone != null) Text(p.phone!, style: text.bodySmall, textDirection: TextDirection.ltr),
                    if (p.isMechanic && p.verificationStatus != null) ...[
                      const SizedBox(height: FenakSpacing.xs),
                      _VerificationBadge(status: p.verificationStatus!),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: FenakSpacing.xl),
        _SectionTitle(l10n.profileSection),
        _Tile(
          key: const Key('account-edit-name'),
          icon: Icons.edit_outlined,
          title: l10n.editName,
          onTap: () => _editName(p),
        ),
        _Tile(
          key: const Key('account-photo'),
          icon: Icons.photo_camera_outlined,
          title: p.photoUrl == null ? l10n.photoAdd : l10n.photoChange,
          onTap: _photoBusy ? null : () => _photo(p),
        ),
        _Tile(
          key: const Key('account-phone'),
          icon: Icons.phone_iphone_rounded,
          title: l10n.phoneChangeTitle,
          onTap: () => context.push(p.isMechanic ? Routes.mechanicPhone : Routes.customerPhone),
        ),
        if (!p.isMechanic) ...[
          const SizedBox(height: FenakSpacing.lg),
          _SectionTitle(l10n.vehiclesTitle),
          _Tile(
            key: const Key('account-vehicles'),
            icon: Icons.directions_car_outlined,
            title: l10n.vehiclesTitle,
            trailing: p.vehicleCount == null ? null : '${p.vehicleCount}',
            onTap: () => context.push(Routes.vehicles),
          ),
        ],
        const SizedBox(height: FenakSpacing.lg),
        _SectionTitle(l10n.settingsSection),
        _Tile(
          key: const Key('account-language'),
          icon: Icons.language_rounded,
          title: l10n.languageSetting,
          trailing: locale.isArabic ? l10n.languageArabic : l10n.languageEnglish,
          onTap: () => _setLanguage(locale.isArabic ? LocaleController.english : LocaleController.arabic),
        ),
        const SizedBox(height: FenakSpacing.lg),
        _SectionTitle(l10n.privacySection),
        if (_privacy != null) ...[
          if (_privacy!.reconsentRequired) _Tile(icon: Icons.info_outline_rounded, title: l10n.reconsentNeeded),
          for (final c in _privacy!.consents)
            _Tile(
              icon: Icons.verified_user_outlined,
              title: l10n.privacyAccepted(ltrIsolate(c.version), dateFormat.format(c.acceptedAt.toLocal())),
            ),
        ] else if (_privacyFailed)
          _Tile(icon: Icons.cloud_off_rounded, title: l10n.networkError, onTap: _loadPrivacy)
        else
          const Padding(padding: EdgeInsets.all(FenakSpacing.md), child: LinearProgressIndicator()),
        const SizedBox(height: FenakSpacing.xl),
        FenakButton(
          key: const Key('account-logout'),
          label: l10n.logout,
          icon: Icons.logout_rounded,
          variant: FenakButtonVariant.secondary,
          size: FenakButtonSize.large,
          onPressed: _logout,
        ),
      ],
    );
  }
}

/// The profile photo, loaded through the user-bound link with the bearer token (SEC-16); initials when
/// there is no photo or it cannot be loaded.
class _ProfileAvatar extends StatefulWidget {
  const _ProfileAvatar({super.key, required this.profile, required this.busy, this.onTap});

  final Profile profile;
  final bool busy;
  final VoidCallback? onTap;

  @override
  State<_ProfileAvatar> createState() => _ProfileAvatarState();
}

class _ProfileAvatarState extends State<_ProfileAvatar> {
  Uint8List? _bytes;
  String? _loadedFor;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _load();
  }

  @override
  void didUpdateWidget(_ProfileAvatar old) {
    super.didUpdateWidget(old);
    _load();
  }

  Future<void> _load() async {
    final url = widget.profile.photoUrl;
    if (url == _loadedFor) return;
    _loadedFor = url;
    if (url == null) {
      setState(() => _bytes = null);
      return;
    }
    try {
      final bytes = await context.read<AppServices>().auth.photo(url);
      if (mounted && _loadedFor == url) setState(() => _bytes = bytes.isEmpty ? null : bytes);
    } on ApiException {
      if (mounted && _loadedFor == url) setState(() => _bytes = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final p = widget.profile;
    final bytes = _bytes;
    return Semantics(
      button: widget.onTap != null,
      label: bytes != null ? l10n.photoOf(p.firstName) : (p.photoUrl == null ? l10n.photoAdd : l10n.photoChange),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: widget.onTap,
        child: SizedBox(
          width: 56,
          height: 56,
          child: Stack(
            fit: StackFit.expand,
            children: [
              CircleAvatar(
                radius: 28,
                backgroundColor: FenakColors.brandSubtle,
                foregroundImage: bytes == null ? null : MemoryImage(bytes),
                child: Text(
                  p.firstName.isEmpty ? '?' : p.firstName.characters.first,
                  style: text.titleLarge!.copyWith(color: FenakColors.primary),
                ),
              ),
              if (widget.busy)
                const Padding(padding: EdgeInsets.all(14), child: CircularProgressIndicator(strokeWidth: 2)),
              if (!widget.busy)
                const PositionedDirectional(
                  end: 0,
                  bottom: 0,
                  child: CircleAvatar(
                    radius: 10,
                    backgroundColor: FenakColors.primary,
                    child: Icon(Icons.photo_camera_rounded, size: 12, color: FenakColors.surface),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.title);

  final String title;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: FenakSpacing.sm),
    child: Semantics(header: true, child: Text(title, style: Theme.of(context).textTheme.titleSmall)),
  );
}

class _Tile extends StatelessWidget {
  const _Tile({super.key, required this.icon, required this.title, this.trailing, this.onTap});

  final IconData icon;
  final String title;
  final String? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: FenakSpacing.sm),
      child: FenakCard(
        onTap: onTap,
        padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.lg, vertical: FenakSpacing.md),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: FenakSizes.minTouchTarget - FenakSpacing.md * 2),
          child: Row(
            children: [
              Icon(icon, size: 20, color: onTap == null ? FenakColors.textSecondary : FenakColors.primary),
              const SizedBox(width: FenakSpacing.md),
              Expanded(child: Text(title, style: onTap == null ? text.bodySmall : text.bodyMedium)),
              if (trailing != null) Text(trailing!, style: text.labelMedium!.copyWith(color: FenakColors.primary)),
              if (onTap != null) const Icon(Icons.chevron_right_rounded, color: FenakColors.textSecondary),
            ],
          ),
        ),
      ),
    );
  }
}

class _VerificationBadge extends StatelessWidget {
  const _VerificationBadge({required this.status});

  final VerificationStatus status;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return switch (status) {
      VerificationStatus.verified => StatusBadge(label: l10n.statusVerified, type: StatusBadgeType.success),
      VerificationStatus.pending => StatusBadge(label: l10n.statusPending, type: StatusBadgeType.warning),
      VerificationStatus.rejected => StatusBadge(label: l10n.statusRejected, type: StatusBadgeType.emergency),
    };
  }
}

class _EditNameDialog extends StatefulWidget {
  const _EditNameDialog({required this.profile, required this.services});

  final Profile profile;
  final AppServices services;

  @override
  State<_EditNameDialog> createState() => _EditNameDialogState();
}

class _EditNameDialogState extends State<_EditNameDialog> {
  late final _first = TextEditingController(text: widget.profile.firstName);
  late final _last = TextEditingController(text: widget.profile.lastName);
  bool _busy = false;
  bool _showErrors = false;
  String? _error;

  @override
  void dispose() {
    _first.dispose();
    _last.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final first = _first.text.trim();
    final last = _last.text.trim();
    if (first.isEmpty || last.isEmpty) {
      setState(() => _showErrors = true);
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final p = await widget.services.auth.updateMe(firstName: first, lastName: last);
      if (mounted) Navigator.of(context).pop(p);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = errorText(AppLocalizations.of(context), e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AlertDialog(
      title: Text(l10n.editName),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            FormErrorBanner(message: _error),
            FenakTextField(
              fieldKey: const Key('edit-first'),
              controller: _first,
              label: l10n.firstNameLabel,
              inputFormatters: [LengthLimitingTextInputFormatter(Validators.nameMaxLength)],
              errorText: _showErrors && _first.text.trim().isEmpty ? l10n.nameRequired : null,
            ),
            const SizedBox(height: FenakSpacing.lg),
            FenakTextField(
              fieldKey: const Key('edit-last'),
              controller: _last,
              label: l10n.lastNameLabel,
              inputFormatters: [LengthLimitingTextInputFormatter(Validators.nameMaxLength)],
              errorText: _showErrors && _last.text.trim().isEmpty ? l10n.nameRequired : null,
            ),
          ],
        ),
      ),
      actions: [
        FenakButton(
          label: l10n.cancel,
          variant: FenakButtonVariant.secondary,
          onPressed: () => Navigator.of(context).pop(),
        ),
        FenakButton(key: const Key('edit-save'), label: l10n.save, loading: _busy, onPressed: _save),
      ],
    );
  }
}
