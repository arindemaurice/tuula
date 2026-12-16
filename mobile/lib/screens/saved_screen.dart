import 'package:flutter/material.dart';
import '../core/api_client.dart';

class SavedScreen extends StatefulWidget {
  const SavedScreen({super.key, required this.apiClient});
  final TuulaApiClient apiClient;

  @override
  State<SavedScreen> createState() => _SavedScreenState();
}

class _SavedScreenState extends State<SavedScreen> {
  bool _loading = true;
  String? _error;
  List<dynamic> _items = [];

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
      final list = await widget.apiClient.getSavedListings();
      if (mounted) setState(() => _items = list);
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
    if (_items.isEmpty) return const Center(child: Text('No saved properties yet.'));
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _items.length,
      itemBuilder: (context, index) {
        final detail = (_items[index]['listing_detail'] as Map<String, dynamic>?) ?? {};
        return Card(
          child: ListTile(
            title: Text((detail['headline'] as String?) ?? 'Saved Listing'),
            subtitle: Text('UGX ${detail['rent_amount'] ?? 0} • ${detail['neighbourhood'] ?? ''}'),
          ),
        );
      },
    );
  }
}
