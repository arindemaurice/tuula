class AdvertiserSummary {
  AdvertiserSummary({
    required this.userId,
    required this.displayName,
    required this.advertiserType,
    required this.isVerified,
    required this.verificationLabel,
    required this.activeListingsCount,
  });

  final String userId;
  final String displayName;
  final String advertiserType;
  final bool isVerified;
  final String verificationLabel;
  final int activeListingsCount;

  factory AdvertiserSummary.fromJson(Map<String, dynamic> json) {
    final ver = (json['verification'] as Map<String, dynamic>?) ?? {};
    return AdvertiserSummary(
      userId: json['user_id'] as String,
      displayName: json['display_name'] as String,
      advertiserType: json['advertiser_type'] as String,
      isVerified: (ver['is_verified'] as bool?) ?? false,
      verificationLabel: (ver['label'] as String?) ?? 'Unverified',
      activeListingsCount: (json['active_listings_count'] as int?) ?? 0,
    );
  }
}

class ListingModel {
  ListingModel({
    required this.id,
    required this.headline,
    required this.neighbourhood,
    required this.district,
    required this.propertyType,
    required this.rentAmount,
    required this.rentFrequency,
    required this.bedrooms,
    required this.bathrooms,
    required this.advertiser,
  });

  final String id;
  final String headline;
  final String neighbourhood;
  final String district;
  final String propertyType;
  final int rentAmount;
  final String rentFrequency;
  final int bedrooms;
  final int bathrooms;
  final AdvertiserSummary advertiser;

  factory ListingModel.fromJson(Map<String, dynamic> json) {
    return ListingModel(
      id: json['id'] as String,
      headline: json['headline'] as String,
      neighbourhood: json['neighbourhood'] as String,
      district: json['district'] as String,
      propertyType: json['property_type'] as String,
      rentAmount: json['rent_amount'] as int,
      rentFrequency: json['rent_frequency'] as String,
      bedrooms: (json['bedrooms'] as int?) ?? 0,
      bathrooms: (json['bathrooms'] as int?) ?? 1,
      advertiser: AdvertiserSummary.fromJson(json['advertiser'] as Map<String, dynamic>),
    );
  }
}
