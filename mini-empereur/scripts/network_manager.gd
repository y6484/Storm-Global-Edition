extends Node

signal connection_status(message: String)
signal remote_input_received(peer_id: int, input_data: Dictionary)
signal world_state_received(state: Dictionary)
signal lan_game_found(game: Dictionary)
signal lan_discovery_finished(games: Array)

const DEFAULT_PORT := 7777
const DISCOVERY_PORT := 7778
const MAX_PLAYERS := 20
const LAN_MAGIC := "MINI_EMPEREUR_LAN_V1"
const ADVERTISE_INTERVAL := 1.0

var peer: ENetMultiplayerPeer
var discovery_socket: PacketPeerUDP
var lan_games: Dictionary = {}
var is_lan_host := false
var is_discovering_lan := false
var advertise_timer := 0.0
var discovery_timer := 0.0
var local_room_name := "Partie locale"
var lan_port := DEFAULT_PORT
var lan_max_players := MAX_PLAYERS

func _process(delta: float) -> void:
	if discovery_socket == null:
		return
	_poll_discovery_packets()
	if is_lan_host:
		advertise_timer += delta
		if advertise_timer >= ADVERTISE_INTERVAL:
			advertise_timer = 0.0
			_advertise_lan_game()
	if is_discovering_lan:
		discovery_timer += delta
		if discovery_timer >= 6.0:
			is_discovering_lan = false
			lan_discovery_finished.emit(lan_games.values())

func host_game(port: int = DEFAULT_PORT, max_players: int = MAX_PLAYERS) -> Error:
	return _create_server(port, max_players)

# Héberge une partie sur le réseau local (même Wi-Fi ou point d'accès mobile).
# Aucun accès Internet ni serveur central n'est nécessaire.
func host_lan_game(room_name: String = "Partie locale", port: int = DEFAULT_PORT, max_players: int = MAX_PLAYERS) -> Error:
	var result := _create_server(port, max_players)
	if result != OK:
		return result
	lan_port = port
	lan_max_players = clampi(max_players, 2, MAX_PLAYERS)
	local_room_name = room_name
	discovery_socket = PacketPeerUDP.new()
	var bind_result := discovery_socket.bind(DISCOVERY_PORT, "*")
	if bind_result != OK:
		leave_game()
		connection_status.emit("Découverte locale indisponible : port UDP %d" % DISCOVERY_PORT)
		return bind_result
	discovery_socket.set_broadcast_enabled(true)
	is_lan_host = true
	advertise_timer = ADVERTISE_INTERVAL
	_advertise_lan_game()
	connection_status.emit("Partie locale créée. Les appareils sur le même réseau peuvent la trouver.")
	return OK

func _create_server(port: int, max_players: int) -> Error:
	peer = ENetMultiplayerPeer.new()
	var total_capacity := clampi(max_players, 2, MAX_PLAYERS)
	var result := peer.create_server(port, total_capacity - 1)
	if result != OK:
		connection_status.emit("Impossible d'ouvrir le serveur : %s" % error_string(result))
		peer = null
		return result
	multiplayer.multiplayer_peer = peer
	if not multiplayer.peer_connected.is_connected(_on_peer_connected):
		multiplayer.peer_connected.connect(_on_peer_connected)
	if not multiplayer.peer_disconnected.is_connected(_on_peer_disconnected):
		multiplayer.peer_disconnected.connect(_on_peer_disconnected)
	connection_status.emit("Serveur prêt sur le port UDP %d" % port)
	return OK

# Recherche les parties hébergées sur le même réseau Wi-Fi ou hotspot.
func discover_lan_games() -> Error:
	_close_discovery_socket()
	lan_games.clear()
	discovery_socket = PacketPeerUDP.new()
	var result := discovery_socket.bind(DISCOVERY_PORT, "*")
	if result != OK:
		discovery_socket = null
		connection_status.emit("Impossible de démarrer la recherche locale.")
		return result
	discovery_socket.set_broadcast_enabled(true)
	discovery_socket.set_dest_address("255.255.255.255", DISCOVERY_PORT)
	is_discovering_lan = true
	discovery_timer = 0.0
	discovery_socket.put_packet(JSON.stringify({"magic": LAN_MAGIC, "kind": "discover"}).to_utf8_buffer())
	connection_status.emit("Recherche de parties à proximité…")
	return OK

func join_discovered_game(game: Dictionary) -> Error:
	var address := str(game.get("address", ""))
	if address.is_empty():
		return ERR_INVALID_PARAMETER
	stop_lan_discovery()
	return join_game(address, int(game.get("port", DEFAULT_PORT)))

func join_game(address: String, port: int = DEFAULT_PORT) -> Error:
	if address.strip_edges().is_empty():
		connection_status.emit("Adresse du serveur manquante")
		return ERR_INVALID_PARAMETER
	peer = ENetMultiplayerPeer.new()
	var result := peer.create_client(address.strip_edges(), port)
	if result != OK:
		connection_status.emit("Connexion impossible : %s" % error_string(result))
		peer = null
		return result
	multiplayer.multiplayer_peer = peer
	if not multiplayer.connected_to_server.is_connected(_on_connected):
		multiplayer.connected_to_server.connect(_on_connected)
	if not multiplayer.connection_failed.is_connected(_on_connection_failed):
		multiplayer.connection_failed.connect(_on_connection_failed)
	if not multiplayer.server_disconnected.is_connected(_on_server_disconnected):
		multiplayer.server_disconnected.connect(_on_server_disconnected)
	connection_status.emit("Connexion au serveur en cours…")
	return OK

func stop_lan_discovery() -> void:
	is_discovering_lan = false
	if not is_lan_host:
		_close_discovery_socket()

func leave_game() -> void:
	multiplayer.multiplayer_peer = null
	peer = null
	is_lan_host = false
	is_discovering_lan = false
	_close_discovery_socket()
	connection_status.emit("Déconnecté")

func _close_discovery_socket() -> void:
	if discovery_socket != null:
		discovery_socket.close()
		discovery_socket = null

func _advertise_lan_game() -> void:
	if discovery_socket == null or not is_lan_host:
		return
	var packet := {
		"magic": LAN_MAGIC,
		"kind": "host",
		"name": local_room_name,
		"port": lan_port,
		"players": multiplayer.get_peers().size() + 1,
		"max_players": lan_max_players
	}
	discovery_socket.set_dest_address("255.255.255.255", DISCOVERY_PORT)
	discovery_socket.put_packet(JSON.stringify(packet).to_utf8_buffer())

func _poll_discovery_packets() -> void:
	while discovery_socket != null and discovery_socket.get_available_packet_count() > 0:
		var raw := discovery_socket.get_packet().get_string_from_utf8()
		var sender := discovery_socket.get_packet_ip()
		var parsed = JSON.parse_string(raw)
		if typeof(parsed) != TYPE_DICTIONARY:
			continue
		var data: Dictionary = parsed
		if data.get("magic", "") != LAN_MAGIC:
			continue
		if data.get("kind", "") == "discover" and is_lan_host:
			_advertise_lan_game()
		elif data.get("kind", "") == "host" and is_discovering_lan:
			var game := {
				"name": str(data.get("name", "Partie locale")),
				"address": sender,
				"port": int(data.get("port", DEFAULT_PORT)),
				"players": int(data.get("players", 1)),
				"max_players": int(data.get("max_players", MAX_PLAYERS))
			}
			lan_games[sender] = game
			lan_game_found.emit(game)

func send_input(input_data: Dictionary) -> void:
	if multiplayer.multiplayer_peer == null or multiplayer.is_server():
		return
	rpc_id(1, "receive_player_input", input_data)

@rpc("any_peer", "unreliable_ordered")
func receive_player_input(input_data: Dictionary) -> void:
	if not multiplayer.is_server():
		return
	remote_input_received.emit(multiplayer.get_remote_sender_id(), input_data)

func broadcast_world_state(state: Dictionary) -> void:
	if multiplayer.is_server():
		rpc("receive_world_state", state)

@rpc("authority", "unreliable_ordered")
func receive_world_state(state: Dictionary) -> void:
	world_state_received.emit(state)

func _on_peer_connected(id: int) -> void:
	connection_status.emit("Joueur connecté : %d" % id)

func _on_peer_disconnected(id: int) -> void:
	connection_status.emit("Joueur déconnecté : %d" % id)

func _on_connected() -> void:
	connection_status.emit("Connecté au serveur")

func _on_connection_failed() -> void:
	connection_status.emit("Échec de connexion")
	leave_game()

func _on_server_disconnected() -> void:
	connection_status.emit("Serveur déconnecté")
	leave_game()
