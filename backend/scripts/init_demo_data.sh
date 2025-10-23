#!/bin/bash
# Initialize demo data for Space Reservation System

API_BASE="http://localhost:8080/api"

echo "🚀 Initializing demo data for Space Reservation System..."
echo ""

# Create spaces
echo "📍 Creating spaces..."
SPACE1=$(curl -s -X POST "$API_BASE/spaces" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Conference Room A",
    "timezone": "Asia/Taipei",
    "capacity": 20,
    "address": "Building 1, Floor 2"
  }' | grep -o '"id":[0-9]*' | grep -o '[0-9]*')

SPACE2=$(curl -s -X POST "$API_BASE/spaces" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Meeting Room B",
    "timezone": "Asia/Taipei",
    "capacity": 8,
    "address": "Building 1, Floor 3"
  }' | grep -o '"id":[0-9]*' | grep -o '[0-9]*')

echo "✅ Created Space 1 (ID: $SPACE1): Conference Room A"
echo "✅ Created Space 2 (ID: $SPACE2): Meeting Room B"
echo ""

# Create users
echo "👤 Creating users..."
USER1=$(curl -s -X POST "$API_BASE/users" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Demo User",
    "email": "demo@example.com",
    "phone": "+886912345678"
  }' | grep -o '"id":[0-9]*' | grep -o '[0-9]*')

USER2=$(curl -s -X POST "$API_BASE/users" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Chen",
    "email": "alice@example.com",
    "phone": "+886987654321"
  }' | grep -o '"id":[0-9]*' | grep -o '[0-9]*')

echo "✅ Created User 1 (ID: $USER1): Demo User"
echo "✅ Created User 2 (ID: $USER2): Alice Chen"
echo ""

# Create slots for today and next 7 days
echo "📅 Creating time slots..."
for i in {0..7}; do
  DATE=$(date -v+${i}d +%Y-%m-%d 2>/dev/null || date -d "+${i} days" +%Y-%m-%d)
  
  curl -s -X POST "$API_BASE/slots/batch" \
    -H "Content-Type: application/json" \
    -d "{
      \"space_id\": $SPACE1,
      \"date_ymd\": \"$DATE\",
      \"timezone\": \"Asia/Taipei\",
      \"blocked_hours\": [0, 1, 2, 3, 4, 5, 6, 7, 22, 23]
    }" > /dev/null
  
  echo "✅ Created slots for $DATE (Space: Conference Room A)"
done
echo ""

# Create some sample reservations
echo "📝 Creating sample reservations..."
TODAY=$(date +%Y-%m-%d)
TOMORROW=$(date -v+1d +%Y-%m-%d 2>/dev/null || date -d "+1 days" +%Y-%m-%d)

curl -s -X POST "$API_BASE/reservations" \
  -H "Content-Type: application/json" \
  -d "{
    \"space_id\": $SPACE1,
    \"user_id\": $USER1,
    \"date_ymd\": \"$TODAY\",
    \"hours\": [9, 10, 11],
    \"notes\": \"Morning team meeting\"
  }" > /dev/null

echo "✅ Created reservation for $TODAY, 09:00-12:00 (Demo User)"

curl -s -X POST "$API_BASE/reservations" \
  -H "Content-Type: application/json" \
  -d "{
    \"space_id\": $SPACE1,
    \"user_id\": $USER2,
    \"date_ymd\": \"$TOMORROW\",
    \"hours\": [14, 15, 16],
    \"notes\": \"Client presentation\"
  }" > /dev/null

echo "✅ Created reservation for $TOMORROW, 14:00-17:00 (Alice Chen)"
echo ""

echo "🎉 Demo data initialization complete!"
echo ""
echo "📊 Summary:"
echo "  - 2 Spaces created"
echo "  - 2 Users created"
echo "  - 8 days of slots created (today + 7 days)"
echo "  - 2 sample reservations created"
echo ""
echo "🌐 Next steps:"
echo "  1. Open frontend: http://localhost:3000"
echo "  2. Check admin page: http://localhost:3000/admin"
echo "  3. View reservations: http://localhost:3000/reservations"
echo ""

