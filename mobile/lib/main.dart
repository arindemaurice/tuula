import 'package:flutter/material.dart';
import 'core/api_client.dart';
import 'screens/discovery_screen.dart';

void main() {
  runApp(TuulaApp(apiClient: TuulaApiClient()));
}

class TuulaApp extends StatefulWidget {
  const TuulaApp({super.key, required this.apiClient});

  final TuulaApiClient apiClient;

  @override
  State<TuulaApp> createState() => _TuulaAppState();
}

class _TuulaAppState extends State<TuulaApp> {
  int _tabIndex = 0;

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.sizeOf(context).width >= 900;
    final pages = [
      DiscoveryScreen(apiClient: widget.apiClient),
      const Center(child: Text('Saved Listings — Sign in to sync shortlist')),
      const Center(child: Text('Inbox — Enquiries & Viewing Requests')),
      const Center(child: Text('My Home / Portfolio — Tenancies, Rent & Maintenance')),
      const Center(child: Text('Account & Workspace Switcher')),
    ];

    return MaterialApp(
      title: 'Tuula',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: const Color(0xFF0E6B4E),
        brightness: Brightness.light,
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: const Color(0xFF2AA87E),
        brightness: Brightness.dark,
      ),
      home: Scaffold(
        appBar: AppBar(title: const Text('Tuula — Smarter Renting. Better Living.')),
        body: isWide
            ? Row(
                children: [
                  NavigationRail(
                    selectedIndex: _tabIndex,
                    onDestinationSelected: (i) => setState(() => _tabIndex = i),
                    labelType: NavigationRailLabelType.all,
                    destinations: const [
                      NavigationRailDestination(icon: Icon(Icons.search), label: Text('Discover')),
                      NavigationRailDestination(icon: Icon(Icons.bookmark_outline), label: Text('Saved')),
                      NavigationRailDestination(icon: Icon(Icons.chat_bubble_outline), label: Text('Inbox')),
                      NavigationRailDestination(icon: Icon(Icons.home_work_outlined), label: Text('My Home')),
                      NavigationRailDestination(icon: Icon(Icons.person_outline), label: Text('Account')),
                    ],
                  ),
                  const VerticalDivider(width: 1),
                  Expanded(child: pages[_tabIndex]),
                ],
              )
            : pages[_tabIndex],
        bottomNavigationBar: isWide
            ? null
            : NavigationBar(
                selectedIndex: _tabIndex,
                onDestinationSelected: (i) => setState(() => _tabIndex = i),
                destinations: const [
                  NavigationDestination(icon: Icon(Icons.search), label: 'Discover'),
                  NavigationDestination(icon: Icon(Icons.bookmark_outline), label: 'Saved'),
                  NavigationDestination(icon: Icon(Icons.chat_bubble_outline), label: 'Inbox'),
                  NavigationDestination(icon: Icon(Icons.home_work_outlined), label: 'My Home'),
                  NavigationDestination(icon: Icon(Icons.person_outline), label: 'Account'),
                ],
              ),
      ),
    );
  }
}
