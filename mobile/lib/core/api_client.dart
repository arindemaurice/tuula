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

  Future<String?> getAccessToken() => _storage.read(key: 'tuula_access');

  Future<void> clearTokens() async {
    await _storage.delete(key: 'tuula_access');
    await _storage.delete(key: 'tuula_refresh');
  }

  Future<Map<String, String>> _authHeaders() async {
    final token = await getAccessToken();
    return {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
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
    final res = await http.post(
      Uri.parse('$baseUrl/auth/login/'),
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

  Future<void> logout() async {
    final refresh = await _storage.read(key: 'tuula_refresh');
    final headers = await _authHeaders();
    if (refresh != null) {
      try {
        await http.post(Uri.parse('$baseUrl/auth/logout/'), headers: headers, body: jsonEncode({'refresh': refresh}));
      } catch (_) {}
    }
    await clearTokens();
  }

  Future<Map<String, dynamic>> getMe() async {
    final res = await http.get(Uri.parse('$baseUrl/me/'), headers: await _authHeaders());
    if (res.statusCode != 200) throw Exception('Sign in required (${res.statusCode})');
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<List<dynamic>> getSavedListings() async {
    final res = await http.get(Uri.parse('$baseUrl/me/saved-listings/'), headers: await _authHeaders());
    if (res.statusCode != 200) throw Exception('Sign in required (${res.statusCode})');
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    return (data['results'] as List<dynamic>?) ?? [];
  }

  Future<List<dynamic>> getEnquiries() async {
    final res = await http.get(Uri.parse('$baseUrl/enquiries/'), headers: await _authHeaders());
    if (res.statusCode != 200) throw Exception('Sign in required (${res.statusCode})');
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    return (data['results'] as List<dynamic>?) ?? [];
  }

  Future<List<dynamic>> getTenancies() async {
    final res = await http.get(Uri.parse('$baseUrl/tenancies/'), headers: await _authHeaders());
    if (res.statusCode != 200) throw Exception('Sign in required (${res.statusCode})');
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    return (data['results'] as List<dynamic>?) ?? [];
  }
}
