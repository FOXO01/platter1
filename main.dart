
import 'package:flutter/material.dart';
import 'package:google_generative_ai/google_generative_ai.dart';
import 'dart:convert';
import 'package:lucide_icons/lucide_icons.dart';

void main() {
  runApp(const PlatterApp());
}

class PlatterApp extends StatefulWidget {
  const PlatterApp({super.key});

  @override
  State<PlatterApp> createState() => _PlatterAppState();
}

class _PlatterAppState extends State<PlatterApp> {
  ThemeMode _themeMode = ThemeMode.system;
  Locale _locale = const Locale('en');

  void _updateTheme(ThemeMode mode) {
    setState(() => _themeMode = mode);
  }

  void _updateLocale(String code) {
    setState(() => _locale = Locale(code));
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Platter',
      debugShowCheckedModeBanner: false,
      themeMode: _themeMode,
      locale: _locale,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: Colors.orange,
        brightness: Brightness.light,
        fontFamily: 'Plus Jakarta Sans',
        visualDensity: VisualDensity.adaptivePlatformDensity,
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: Colors.orange,
        brightness: Brightness.dark,
        fontFamily: 'Plus Jakarta Sans',
        visualDensity: VisualDensity.adaptivePlatformDensity,
      ),
      home: MainScaffold(
        onThemeChanged: _updateTheme,
        onLocaleChanged: _updateLocale,
        currentLocale: _locale.languageCode,
        currentThemeMode: _themeMode,
      ),
    );
  }
}

class MainScaffold extends StatefulWidget {
  final Function(ThemeMode) onThemeChanged;
  final Function(String) onLocaleChanged;
  final String currentLocale;
  final ThemeMode currentThemeMode;

  const MainScaffold({
    super.key,
    required this.onThemeChanged,
    required this.onLocaleChanged,
    required this.currentLocale,
    required this.currentThemeMode,
  });

  @override
  State<MainScaffold> createState() => _MainScaffoldState();
}

class _MainScaffoldState extends State<MainScaffold> {
  int _selectedIndex = 0;
  int _xp = 250;
  int _level = 1;

  final List<String> _languages = ['en', 'ar', 'fr', 'es', 'zh', 'ja'];
  final Map<String, String> _flags = {
    'en': '🇺🇸', 'ar': '🇸🇦', 'fr': '🇫🇷', 'es': '🇪🇸', 'zh': '🇨🇳', 'ja': '🇯🇵'
  };

  void _addManualItem() {
    // In a full Flutter app, this would show a dialog.
    // For this context, we just simulate adding an item.
    setState(() {
      _xp += 50;
      if (_xp >= 1000) {
        _xp -= 1000;
        _level += 1;
      }
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Add manual item clicked')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.orange.shade700,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(LucideIcons.chefHat, color: Colors.white, size: 20),
            ),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Platter', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 18)),
                Text(
                  'LVL $_level • ${_xp}/1000 XP',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                    color: Colors.orange.shade600,
                    letterSpacing: 1.2,
                  ),
                ),
              ],
            ),
          ],
        ),
        actions: [
          _buildLanguageSelector(),
          IconButton(
            onPressed: () {
              widget.onThemeChanged(
                isDark ? ThemeMode.light : ThemeMode.dark,
              );
            },
            icon: Icon(isDark ? LucideIcons.sun : LucideIcons.moon),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: IndexedStack(
        index: _selectedIndex,
        children: [
          _buildFridgeView(),
          const Center(child: Text('Recipes Page')),
          const Center(child: Text('Challenges Page')),
          _buildSettingsView(),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) => setState(() => _selectedIndex = index),
        destinations: const [
          NavigationDestination(icon: Icon(LucideIcons.refrigerator), label: 'Fridge'),
          NavigationDestination(icon: Icon(LucideIcons.utensils), label: 'Recipes'),
          NavigationDestination(icon: Icon(LucideIcons.award), label: 'Badges'),
          NavigationDestination(icon: Icon(LucideIcons.settings), label: 'Settings'),
        ],
      ),
      floatingActionButton: _selectedIndex == 0
          ? FloatingActionButton(
              onPressed: _addManualItem,
              backgroundColor: Colors.orange.shade600,
              foregroundColor: Colors.white,
              child: const Icon(LucideIcons.plus),
            )
          : null,
    );
  }

  Widget _buildLanguageSelector() {
    return PopupMenuButton<String>(
      onSelected: widget.onLocaleChanged,
      offset: const Offset(0, 45),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          border: Border.all(color: Theme.of(context).dividerColor),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(LucideIcons.globe, size: 14, color: Colors.orange),
            const SizedBox(width: 6),
            Text(
              widget.currentLocale.toUpperCase(),
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900),
            ),
            const Icon(Icons.arrow_drop_down, size: 16),
          ],
        ),
      ),
      itemBuilder: (context) => _languages.map((lang) {
        return PopupMenuItem(
          value: lang,
          child: Row(
            children: [
              Text(_flags[lang]!, style: const TextStyle(fontSize: 18)),
              const SizedBox(width: 12),
              Text(lang.toUpperCase(), style: const TextStyle(fontWeight: FontWeight.bold)),
            ],
          ),
        );
      }).toList(),
    );
  }

  Widget _buildFridgeView() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [Colors.stone.shade900, Colors.stone.shade800],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(32),
              boxShadow: [
                BoxShadow(
                  color: Colors.orange.withOpacity(0.1),
                  blurRadius: 20,
                  offset: const Offset(0, 10),
                )
              ],
            ),
            child: Row(
              children: [
                const Text('🍳', style: TextStyle(fontSize: 48)),
                const SizedBox(width: 20),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: const [
                          Icon(LucideIcons.sparkles, color: Colors.orange, size: 12),
                          SizedBox(width: 4),
                          Text('DAILY MISSION', style: TextStyle(color: Colors.orange, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 2)),
                        ],
                      ),
                      const Text('Egg-cellent Choice!', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900)),
                      const Text('Manual items earn you bonus XP today.', style: TextStyle(color: Colors.stone, fontSize: 12)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 32),
          const Text('Your Fridge', style: TextStyle(fontSize: 32, fontWeight: FontWeight.w900, letterSpacing: -1)),
          const SizedBox(height: 20),
          _buildEmptyState(),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 64),
      decoration: BoxDecoration(
        color: Theme.of(context).cardColor,
        borderRadius: BorderRadius.circular(40),
        border: Border.all(color: Theme.of(context).dividerColor, width: 2),
      ),
      child: Column(
        children: [
          Icon(LucideIcons.plus, size: 48, color: Theme.of(context).disabledColor.withOpacity(0.2)),
          const SizedBox(height: 16),
          const Text('Fridge is empty', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
          const Text('Tap the + button to add your items!', style: TextStyle(color: Colors.grey)),
        ],
      ),
    );
  }

  Widget _buildSettingsView() {
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        const Text('Settings', style: TextStyle(fontSize: 32, fontWeight: FontWeight.w900)),
        const SizedBox(height: 24),
        _buildSettingsCard(
          title: 'Appearance',
          icon: LucideIcons.sun,
          children: [
            ListTile(
              title: const Text('Dark Mode', style: TextStyle(fontWeight: FontWeight.bold)),
              trailing: Switch(
                value: Theme.of(context).brightness == Brightness.dark,
                onChanged: (val) => widget.onThemeChanged(val ? ThemeMode.dark : ThemeMode.light),
              ),
            ),
          ],
        ),
        const SizedBox(height: 24),
        _buildSettingsCard(
          title: 'Account',
          icon: LucideIcons.user,
          children: [
            ListTile(
              leading: const Icon(LucideIcons.trash2, color: Colors.red),
              title: const Text('Clear All Data', style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
              onTap: () {},
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildSettingsCard({required String title, required IconData icon, required List<Widget> children}) {
    return Container(
      decoration: BoxDecoration(
        color: Theme.of(context).cardColor,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: Theme.of(context).dividerColor),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Icon(icon, size: 16, color: Colors.grey),
                const SizedBox(width: 8),
                Text(title.toUpperCase(), style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.5, color: Colors.grey)),
              ],
            ),
          ),
          ...children,
        ],
      ),
    );
  }
}
