import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:tuula_mobile/core/api_client.dart';
import 'package:tuula_mobile/main.dart';

void main() {
  testWidgets('TuulaApp renders navigation and title', (WidgetTester tester) async {
    await tester.pumpWidget(TuulaApp(apiClient: TuulaApiClient()));
    expect(find.text('Tuula — Smarter Renting. Better Living.'), findsOneWidget);
    expect(find.byIcon(Icons.search), findsWidgets);
  });
}
