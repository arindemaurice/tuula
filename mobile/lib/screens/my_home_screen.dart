import 'package:flutter/material.dart';
import '../core/api_client.dart';

class MyHomeScreen extends StatefulWidget {
  const MyHomeScreen({super.key, required this.apiClient});
  final TuulaApiClient apiClient;

  @override
  State<MyHomeScreen> createState() => _MyHomeScreenState();
}

class _MyHomeScreenState extends State<MyHomeScreen> {
  bool _loading = true;
  String? _error;
  List<dynamic> _tenancies = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await widget.apiClient.getTenancies();
      if (mounted) setState(() => _tenancies = list);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(_error!, textAlign: TextAlign.center),
            const SizedBox(height: 10),
            OutlinedButton(onPressed: _load, child: const Text('Retry')),
          ],
        ),
      );
    }
    if (_tenancies.isEmpty) return const Center(child: Text('No active tenancies.'));
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _tenancies.length,
      itemBuilder: (context, index) {
        final t = _tenancies[index] as Map<String, dynamic>;
        return Card(
          child: ListTile(
            title: Text('${t['property_title'] ?? 'Property'} — Unit ${t['unit_code'] ?? ''}'),
            subtitle: Text('UGX ${t['rent_amount'] ?? 0} (${t['status'] ?? ''})'),
          ),
        );
      },
    );
  }
}
