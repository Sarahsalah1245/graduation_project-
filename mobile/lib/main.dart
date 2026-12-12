import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'app.dart';
import 'core/locale/locale_controller.dart';

void main() {
  runApp(ChangeNotifierProvider(create: (_) => LocaleController(), child: const FenakApp()));
}
