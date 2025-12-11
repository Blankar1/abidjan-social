// app/components/EventCard.js - Carte réutilisable pour afficher un événement
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';

export default function EventCard({ event, showJoinButton = true }) {
  const router = useRouter();

  // Formate la date en français
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Récupère l'icône selon le type d'événement
  const getEventIcon = (type) => {
    return type === 'date' ? '💕' : '👥';
  };

  // Récupère la couleur selon le type d'événement
  const getEventColor = (type) => {
    return type === 'date' ? '#E91E63' : '#2196F3';
  };

  // Affiche les premiers tags
  const displayTags = () => {
    return event.tags?.slice(0, 3).join(' - ') || '';
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/events/${event._id}`)}
    >
      <View style={styles.header}>
        <Text style={styles.icon}>{getEventIcon(event.type)}</Text>
        <Text style={styles.title} numberOfLines={1}>
          {event.title}
        </Text>
        <View style={[styles.typeBadge, { backgroundColor: getEventColor(event.type) }]}>
          <Text style={styles.typeText}>
            {event.type === 'date' ? 'Date' : 'Sortie'}
          </Text>
        </View>
      </View>

      {/* Description */}
      <Text style={styles.description} numberOfLines={2}>
        {event.description}
      </Text>

      {/* Tags */}
      {event.tags && event.tags.length > 0 && (
        <Text style={styles.tags}>{displayTags()}</Text>
      )}

      {/* Infos date et lieu */}
      <View style={styles.infoRow}>
        <Text style={styles.infoText}>📅 {formatDate(event.date)}</Text>
        <Text style={styles.infoText}>📍 {event.location?.name || event.location}</Text>
      </View>

      {/* Participants */}
      <View style={styles.participantsRow}>
        <Text style={styles.participantsText}>
          👥 {event.participants?.length || 0}/{event.maxParticipants || 0} participants
        </Text>
        {event.createdBy && (
          <Text style={styles.creatorText}>
            Organisé par {event.createdBy.name || 'Anonyme'}
          </Text>
        )}
      </View>

      {/* Bouton Voir Détails */}
      {showJoinButton && (
        <TouchableOpacity
          style={[styles.joinButton, { backgroundColor: getEventColor(event.type) }]}
          onPress={(e) => {
            e.stopPropagation();
            router.push(`/events/${event._id}`);
          }}
        >
          <Text style={styles.joinButtonText}>Voir Détails</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  icon: {
    fontSize: 24,
    marginRight: 10,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
  },
  typeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  description: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 10,
  },
  tags: {
    fontSize: 12,
    color: '#FF6B00',
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 12,
    color: '#888888',
  },
  participantsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  participantsText: {
    fontSize: 12,
    color: '#666666',
  },
  creatorText: {
    fontSize: 12,
    color: '#888888',
    fontStyle: 'italic',
  },
  joinButton: {
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});