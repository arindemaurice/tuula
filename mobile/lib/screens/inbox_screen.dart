import 'package:flutter/material.dart';
import '../core/api_client.dart';

class InboxScreen extends StatefulWidget {
  const InboxScreen({super.key, required this.apiClient});
  final TuulaApiClient apiClient;

  @override
  State<InboxScreen> createState() => _InboxScreenState();
}

class _InboxScreenState extends State<InboxScreen> {
  bool _loading = true;
  String? _error;
  List<dynamic> _enquiries = [];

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
      final list = await widget.apiClient.getEnquiries();
      if (mounted) setState(() => _enquiries = list);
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
    if (_enquiries.isEmpty) return const Center(child: Text('No enquiries yet.'));
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _enquiries.length,
      itemBuilder: (context, index) {
        final item = _enquiries[index] as Map<String, dynamic>;
        return Card(
          child: ListTile(
            title: Text((item['listing_headline'] as String?) ?? 'Enquiry'),
            subtitle: Text('Status: ${item['status'] ?? 'open'}'),
          ),
        );
      },
    );
  }
}
