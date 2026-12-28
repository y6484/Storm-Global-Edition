extends Node
signal connection_status(message: String)
signal remote_input_received(peer_id: int, input_data: Dictionary)
signal world_state_received(state: Dictionary)

const DEFAULT_PORT := 7777
const MAX_PLAYERS := 20
var peer: ENetMultiplayerPeer

func host_game(port: int = DEFAULT_PORT, max_players: int = MAX_PLAYERS) -> Error:
	peer = ENetMultiplayerPeer.new()
	var result := peer.create_server(port, max_players)
	if result != OK:
		connection_status.emit("Impossible d'ouvrir le serveur : %s" % error_string(result))
		peer = null
		return result
	multiplayer.multiplayer_peer = peer
	multiplayer.peer_connected.connect(_on_peer_connected)
	multiplayer.peer_disconnected.connect(_on_peer_disconnected)
	connection_status.emit("Serveur prêt sur le port UDP %d" % port)
	return OK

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
	multiplayer.connected_to_server.connect(_on_connected)
	multiplayer.connection_failed.connect(_on_connection_failed)
	multiplayer.server_disconnected.connect(_on_server_disconnected)
	connection_status.emit("Connexion au serveur en cours…")
	return OK

func leave_game() -> void:
	multiplayer.multiplayer_peer = null
	peer = null
	connection_status.emit("Déconnecté")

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
