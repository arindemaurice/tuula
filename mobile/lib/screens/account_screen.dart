import 'package:flutter/material.dart';
import '../core/api_client.dart';

class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key, required this.apiClient});
  final TuulaApiClient apiClient;

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  final _idCtrl = TextEditingController();
  final _pwCtrl = TextEditingController();
  bool _loading = true;
  Map<String, dynamic>? _me;
  String? _error;

  @override
  void initState() {
    super.initState();
    _checkSession();
  }

  Future<void> _checkSession() async {
    setState(() => _loading = true);
    try {
      final me = await widget.apiClient.getMe();
      if (mounted) setState(() => _me = me);
    } catch (_) {
      if (mounted) setState(() => _me = null);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _login() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await widget.apiClient.login(_idCtrl.text.trim(), _pwCtrl.text);
      await _checkSession();
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_me != null) {
      final profile = (_me!['profile'] as Map<String, dynamic>?) ?? {};
      final workspaces = (_me!['workspaces'] as List<dynamic>?) ?? [];
      return Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              (profile['display_name'] as String?) ?? 'Tuula User',
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 6),
            Text('Workspaces: ${workspaces.length}'),
            const SizedBox(height: 18),
            FilledButton.tonal(
              onPressed: () async {
                await widget.apiClient.logout();
                await _checkSession();
              },
              child: const Text('Log out'),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Log in to Tuula', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 12),
          if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
          TextField(
            controller: _idCtrl,
            decoration: const InputDecoration(labelText: 'Email or Ugandan phone', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _pwCtrl,
            obscureText: true,
            decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 14),
          FilledButton(onPressed: _login, child: const Text('Log in')),
        ],
      ),
    );
  }
}
