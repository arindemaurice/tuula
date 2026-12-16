import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

class TuulaApiClient {
  TuulaApiClient({
    this.baseUrl = const String.fromEnvironment(
      'TUULA_API_BASE_URL',
      defaultValue: 'http://127.0.0.1:8000/api/v1',
    ),
    FlutterSecureStorage? storage,
  }) : _storage = storage ?? const FlutterSecureStorage();

  final String baseUrl;
  final FlutterSecureStorage _storage;

  Future<void> saveTokens(String access, String refresh) async {
    await _storage.write(key: 'tuula_access', value: access);
    await _storage.write(key: 'tuula_refresh', value: refresh);
  }

  Future<void> clearTokens() async {
    await _storage.delete(key: 'tuula_access');
    await _storage.delete(key: 'tuula_refresh');
  }

  Future<Map<String, dynamic>> getListings({String? neighbourhood, int? maxRent}) async {
    final params = <String, String>{};
    if (neighbourhood != null && neighbourhood.trim().isNotEmpty) {
      params['neighbourhood'] = neighbourhood.trim();
    }
    if (maxRent != null && maxRent > 0) {
      params['max_rent'] = maxRent.toString();
    }
    final uri = Uri.parse('$baseUrl/listings/').replace(queryParameters: params.isEmpty ? null : params);
    final res = await http.get(uri, headers: {'Accept': 'application/json'});
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception('Failed to load listings (${res.statusCode})');
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> login(String identifier, String password) async {
    final uri = Uri.parse('$baseUrl/auth/login/');
    final res = await http.post(
      uri,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'identifier': identifier, 'password': password}),
    );
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode != 200) {
      throw Exception(data['error']?['message'] ?? 'Login failed');
    }
    final tokens = data['tokens'] as Map<String, dynamic>;
    await saveTokens(tokens['access'] as String, tokens['refresh'] as String);
    return data;
  }
}
