extends Node2D
const GRAVITY := 1450.0
const MOVE_SPEED := 390.0
const JUMP_SPEED := -650.0
const JETPACK_FORCE := -1050.0
const WORLD_FLOOR := 625.0
const REMOTE_GROUND_Y := 591.0
const SAVE_PATH := "user://mini_empereur_save.cfg"
const SAVE_BACKUP_PATH := "user://mini_empereur_save.backup.cfg"
const SAVE_SCHEMA_VERSION := 1
var player: CharacterBody2D
var energy_orbs: Array[Vector2] = []
var companion_position := Vector2(260, 520)
var move_left := false
var move_right := false
var jump_held := false
var jump_was_held := false
var jet_held := false
var facing := 1.0
var fuel := 100.0
var score := 0
var status_label: Label
var fuel_bar: ProgressBar
var progress_bar: ProgressBar
var selected_character := "Ninja"
var ability_cooldown := 0.0
var ability_duration := 0.0
var shield_duration := 0.0
var ability_label: Label
var mode_menu: Control
var mode_status: Label
var lan_games_box: VBoxContainer
var lan_ip_input: LineEdit
var remote_player_states: Dictionary = {}
var remote_player_targets: Dictionary = {}
var remote_player_inputs: Dictionary = {}
var remote_player_velocities: Dictionary = {}
var remote_jump_states: Dictionary = {}
var network_scores: Dictionary = {}
var network_send_timer := 0.0
var network_broadcast_timer := 0.0
var save_timer := 0.0

func _ready() -> void:
	_build_world()
	_build_player()
	_build_collectibles()
	_load_progress()
	_build_ui()
	_refresh_score_label()
	NetworkManager.lan_game_found.connect(_on_lan_game_found)
	NetworkManager.lan_discovery_finished.connect(_on_lan_discovery_finished)
	NetworkManager.connection_status.connect(_on_network_status)
	NetworkManager.remote_input_received.connect(_on_remote_input_received)
	NetworkManager.world_state_received.connect(_on_world_state_received)
	multiplayer.peer_disconnected.connect(_on_remote_peer_disconnected)
	queue_redraw()

func _physics_process(delta: float) -> void:
	if player == null: return
	# Le menu des modes doit réellement mettre le parcours en pause.
	if mode_menu != null and mode_menu.visible:
		player.velocity = Vector2.ZERO
		return
	var direction := float(move_right) - float(move_left)
	var jump_pressed := jump_held and not jump_was_held
	jump_was_held = jump_held
	if direction != 0.0: facing = sign(direction)
	var speed_multiplier := 1.0
	if selected_character == "Hero" and ability_duration > 0.0:
		speed_multiplier = 1.55
	player.velocity.x = direction * MOVE_SPEED * speed_multiplier
	var gravity_multiplier := 0.55 if selected_character == "Spatial" and ability_duration > 0.0 else 1.0
	if not player.is_on_floor():
		player.velocity.y += GRAVITY * gravity_multiplier * delta
	elif jump_pressed:
		player.velocity.y = JUMP_SPEED
	if jet_held and fuel > 0.0:
		player.velocity.y = maxf(player.velocity.y + JETPACK_FORCE * delta, -540.0)
		fuel = maxf(0.0, fuel - 34.0 * delta)
	else:
		fuel = minf(100.0, fuel + 15.0 * delta)
	player.move_and_slide()
	player.global_position.x = clampf(player.global_position.x, 35.0, 1245.0)
	_update_local_network(delta, direction)
	_update_training_companion(delta)
	_collect_energy_orbs()
	if fuel_bar: fuel_bar.value = fuel
	if progress_bar: progress_bar.value = score
	if multiplayer.multiplayer_peer == null:
		save_timer += delta
		if save_timer >= 5.0:
			save_timer = 0.0
			_save_progress()
	ability_cooldown = maxf(0.0, ability_cooldown - delta)
	ability_duration = maxf(0.0, ability_duration - delta)
	shield_duration = maxf(0.0, shield_duration - delta)
	if ability_label:
		ability_label.text = "CAPACITÉ : PRÊTE" if ability_cooldown <= 0.0 else "RECHARGE : %.1fs" % ability_cooldown
	queue_redraw()


# Synchronisation LAN des déplacements uniquement : le serveur hôte calcule
# les positions distantes et diffuse un état commun à tous les appareils.
func _update_local_network(delta: float, direction: float) -> void:
	if multiplayer.multiplayer_peer == null:
		return
	if multiplayer.is_server():
		for peer_id in remote_player_inputs.keys():
			var input_data: Dictionary = remote_player_inputs[peer_id]
			var pos: Vector2 = remote_player_states.get(peer_id, Vector2(640, 520))
			var velocity: Vector2 = remote_player_velocities.get(peer_id, Vector2.ZERO)
			var move_dir := clampf(float(input_data.get("move", 0.0)), -1.0, 1.0)
			velocity.x = move_dir * MOVE_SPEED
			var jump_pressed := bool(input_data.get("jump", false))
			var jump_was_pressed := bool(remote_jump_states.get(peer_id, false))
			if jump_pressed and not jump_was_pressed and pos.y >= REMOTE_GROUND_Y - 1.0:
				velocity.y = JUMP_SPEED
			remote_jump_states[peer_id] = jump_pressed
			if pos.y < REMOTE_GROUND_Y:
				velocity.y += GRAVITY * delta
			else:
				velocity.y = 0.0
			pos += velocity * delta
			pos.x = clampf(pos.x, 35.0, 1245.0)
			if pos.y > REMOTE_GROUND_Y:
				pos.y = REMOTE_GROUND_Y
				velocity.y = 0.0
			remote_player_states[peer_id] = pos
			remote_player_velocities[peer_id] = velocity
		network_broadcast_timer += delta
		if network_broadcast_timer >= 0.05:
			network_broadcast_timer = 0.0
			var players_snapshot: Dictionary = {}
			for peer_id in remote_player_states.keys():
				players_snapshot[str(peer_id)] = remote_player_states[peer_id]
			var scores_snapshot: Dictionary = {}
			for player_id in network_scores.keys():
				scores_snapshot[str(player_id)] = int(network_scores[player_id])
			NetworkManager.broadcast_world_state({
				"host": player.global_position,
				"players": players_snapshot,
				"orbs": energy_orbs,
				"scores": scores_snapshot
			})
	else:
		network_send_timer += delta
		if network_send_timer >= 0.033:
			network_send_timer = 0.0
			NetworkManager.send_input({
				"move": direction,
				"jump": jump_held
			})

func _on_remote_input_received(peer_id: int, input_data: Dictionary) -> void:
	remote_player_inputs[peer_id] = input_data
	if not network_scores.has(peer_id):
		network_scores[peer_id] = 0
	if not remote_player_states.has(peer_id):
		remote_player_states[peer_id] = Vector2(640, 520)
		remote_player_velocities[peer_id] = Vector2.ZERO

func _on_world_state_received(state: Dictionary) -> void:
	var updated: Dictionary = {}
	if state.has("host"):
		updated[1] = state["host"]
	var received: Dictionary = state.get("players", {})
	for peer_key in received.keys():
		updated[int(peer_key)] = received[peer_key]
	# Le serveur diffuse aussi notre position : ne pas dessiner un doublon local.
	var local_peer_id := multiplayer.get_unique_id()
	updated.erase(local_peer_id)
	remote_player_targets = updated
	# Les objets collectables et les scores sont contrôlés par l'hôte.
	if state.has("orbs"):
		energy_orbs.clear()
		for orb_value in state["orbs"]:
			var orb_position: Vector2 = orb_value
			energy_orbs.append(orb_position)
	if state.has("scores"):
		network_scores.clear()
		var received_scores: Dictionary = state["scores"]
		for score_key in received_scores.keys():
			network_scores[int(score_key)] = int(received_scores[score_key])
		score = int(network_scores.get(local_peer_id, 0))
		_refresh_score_label()
	# Initialisation immédiate pour afficher les joueurs dès le premier paquet.
	for peer_id in updated.keys():
		if not remote_player_states.has(peer_id):
			remote_player_states[peer_id] = updated[peer_id]
	# Retire les joueurs qui ne sont plus annoncés par l'hôte.
	for peer_id in remote_player_states.keys():
		if not updated.has(peer_id):
			remote_player_states.erase(peer_id)

func _on_remote_peer_disconnected(peer_id: int) -> void:
	remote_player_inputs.erase(peer_id)
	remote_player_states.erase(peer_id)
	remote_player_targets.erase(peer_id)
	remote_player_velocities.erase(peer_id)
	remote_jump_states.erase(peer_id)
	network_scores.erase(peer_id)
	_refresh_score_label()

func _process(delta: float) -> void:
	# Lissage visuel des personnages distants sur les connexions irrégulières.
	if multiplayer.multiplayer_peer == null or multiplayer.is_server():
		return
	var blend := clampf(delta * 14.0, 0.0, 1.0)
	for peer_id in remote_player_targets.keys():
		var target: Vector2 = remote_player_targets[peer_id]
		if not remote_player_states.has(peer_id):
			remote_player_states[peer_id] = target
		else:
			var current: Vector2 = remote_player_states[peer_id]
			remote_player_states[peer_id] = current.lerp(target, blend)
	queue_redraw()


# Sauvegarde locale versionnée : les données restent dans user:// lors d'une
# mise à jour installée par-dessus la même application signée.
func _load_progress() -> void:
	var config := ConfigFile.new()
	var err := config.load(SAVE_PATH)
	if err != OK and FileAccess.file_exists(SAVE_BACKUP_PATH):
		err = config.load(SAVE_BACKUP_PATH)
	if err != OK:
		return
	var stored_version := int(config.get_value("meta", "schema_version", 0))
	if stored_version > SAVE_SCHEMA_VERSION:
		if status_label:
			status_label.text = "Sauvegarde créée par une version plus récente."
		return
	# Migration v0 -> v1 : initialise les champs absents avec des valeurs sûres.
	if stored_version <= 0:
		stored_version = 1
	score = clampi(int(config.get_value("progress", "score", 0)), 0, 5)
	fuel = clampf(float(config.get_value("progress", "fuel", 100.0)), 0.0, 100.0)
	var saved_character := str(config.get_value("player", "character", "Ninja"))
	if saved_character in ["Ninja", "Hero", "Soldier", "Spatial"]:
		selected_character = saved_character
	var saved_orbs = config.get_value("progress", "orbs", null)
	if saved_orbs is Array:
		energy_orbs.clear()
		for value in saved_orbs:
			if value is Vector2 and energy_orbs.size() < 5:
				energy_orbs.append(value)
	if energy_orbs.is_empty() and score < 5:
		# Une ancienne sauvegarde incomplète repart sur un parcours cohérent.
		_build_collectibles()
	if progress_bar:
		progress_bar.value = score
	if fuel_bar:
		fuel_bar.value = fuel

func _save_progress() -> void:
	if multiplayer.multiplayer_peer != null:
		return # Les scores d'une partie LAN ne remplacent jamais la progression solo.
	var config := ConfigFile.new()
	config.set_value("meta", "schema_version", SAVE_SCHEMA_VERSION)
	config.set_value("progress", "score", clampi(score, 0, 5))
	config.set_value("progress", "fuel", clampf(fuel, 0.0, 100.0))
	config.set_value("progress", "orbs", energy_orbs.duplicate())
	config.set_value("player", "character", selected_character)
	if FileAccess.file_exists(SAVE_PATH):
		DirAccess.copy_absolute(ProjectSettings.globalize_path(SAVE_PATH), ProjectSettings.globalize_path(SAVE_BACKUP_PATH))
	var err := config.save(SAVE_PATH)
	if err != OK:
		push_warning("Impossible d'enregistrer la progression MINI EMPEREUR : %s" % error_string(err))

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_PAUSED:
		_save_progress()

func _build_collectibles() -> void:
	energy_orbs = [Vector2(350, 425), Vector2(790, 340), Vector2(1080, 450), Vector2(570, 550), Vector2(940, 550)]

func _restart_training() -> void:
	# En partie LAN, seul l'hôte peut réinitialiser la manche partagée.
	if multiplayer.multiplayer_peer != null and not multiplayer.is_server():
		if status_label:
			status_label.text = "Seul l'hôte peut recommencer la manche."
		return
	score = 0
	fuel = 100.0
	ability_cooldown = 0.0
	ability_duration = 0.0
	shield_duration = 0.0
	companion_position = Vector2(260, 520)
	player.global_position = Vector2(170, 520)
	player.velocity = Vector2.ZERO
	_build_collectibles()
	if multiplayer.multiplayer_peer != null:
		network_scores.clear()
		network_scores[1] = 0
		for peer_id in remote_player_states.keys():
			network_scores[int(peer_id)] = 0
		_refresh_score_label()
	else:
		_refresh_score_label()
	if progress_bar:
		progress_bar.value = 0
	_save_progress()

func _collect_energy_orbs() -> void:
	if player == null:
		return
	if multiplayer.multiplayer_peer != null:
		if multiplayer.is_server():
			_collect_network_orbs()
		return
	for i in range(energy_orbs.size() - 1, -1, -1):
		if player.global_position.distance_to(energy_orbs[i]) < 48.0:
			energy_orbs.remove_at(i)
			score += 1
			fuel = minf(100.0, fuel + 20.0)
			_refresh_score_label()
			_save_progress()
			if energy_orbs.is_empty() and status_label:
				status_label.text = "PARCOURS TERMINÉ !  •  SCORE : %d" % score

func _collect_network_orbs() -> void:
	# L'hôte décide quel joueur récupère chaque orbe : une seule attribution.
	if not network_scores.has(1):
		network_scores[1] = 0
	var changed := false
	for i in range(energy_orbs.size() - 1, -1, -1):
		var orb_position: Vector2 = energy_orbs[i]
		var collector_id := -1
		if player.global_position.distance_to(orb_position) < 48.0:
			collector_id = 1
		else:
			for peer_id in remote_player_states.keys():
				var remote_position: Vector2 = remote_player_states[peer_id]
				if remote_position.distance_to(orb_position) < 48.0:
					collector_id = int(peer_id)
					break
		if collector_id != -1:
			energy_orbs.remove_at(i)
			network_scores[collector_id] = int(network_scores.get(collector_id, 0)) + 1
			if collector_id == 1:
				fuel = minf(100.0, fuel + 20.0)
			changed = true
	if changed:
		score = int(network_scores.get(1, 0))
		_refresh_score_label()
		if energy_orbs.is_empty() and status_label:
			status_label.text = "MANCHE TERMINÉE !"

func _refresh_score_label() -> void:
	if status_label == null:
		return
	if multiplayer.multiplayer_peer == null:
		status_label.text = "ÉNERGIE COLLECTÉE : %d/5" % score
		return
	var player_ids: Array = network_scores.keys()
	player_ids.sort()
	var score_parts: Array[String] = []
	for player_id in player_ids:
		score_parts.append("%s:%d" % [str(player_id), int(network_scores[player_id])])
	status_label.text = "SCORES — " + "  |  ".join(score_parts)

func _update_training_companion(delta: float) -> void:
	if player == null:
		return
	var target := player.global_position + Vector2(-70.0 * facing, -35.0)
	companion_position = companion_position.lerp(target, minf(1.0, delta * 2.5))

func _build_world() -> void:
	var floor_body := StaticBody2D.new()
	floor_body.position = Vector2(640, WORLD_FLOOR + 40)
	var floor_shape := CollisionShape2D.new()
	var floor_rect := RectangleShape2D.new()
	floor_rect.size = Vector2(1400, 80)
	floor_shape.shape = floor_rect
	floor_body.add_child(floor_shape)
	add_child(floor_body)
	_add_platform(Vector2(350, 475), Vector2(260, 28))
	_add_platform(Vector2(790, 390), Vector2(260, 28))
	_add_platform(Vector2(1080, 500), Vector2(220, 28))

func _add_platform(pos: Vector2, size: Vector2) -> void:
	var body := StaticBody2D.new()
	body.position = pos
	var shape := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = size
	shape.shape = rect
	body.add_child(shape)
	add_child(body)

func _build_player() -> void:
	player = CharacterBody2D.new()
	player.position = Vector2(170, 520)
	player.add_to_group("player")
	var shape := CollisionShape2D.new()
	var capsule := CapsuleShape2D.new()
	capsule.radius = 22
	capsule.height = 68
	shape.shape = capsule
	player.add_child(shape)
	add_child(player)

func _build_ui() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var ui := Control.new()
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(ui)
	_add_button(ui, "◀", Vector2(24, -112), Vector2(82, 82), "left")
	_add_button(ui, "▶", Vector2(116, -112), Vector2(82, 82), "right")
	_add_button(ui, "SAUT", Vector2(-292, -112), Vector2(82, 82), "jump", true)
	_add_button(ui, "JET", Vector2(-200, -112), Vector2(82, 82), "jet", true)
	_add_button(ui, "POUVOIR", Vector2(-384, -112), Vector2(82, 82), "ability", true)
	var character_picker := OptionButton.new()
	character_picker.position = Vector2(250, 18)
	character_picker.add_item("Ninja")
	character_picker.add_item("Hero")
	character_picker.add_item("Soldier")
	character_picker.add_item("Spatial")
	character_picker.item_selected.connect(_on_character_selected)
	ui.add_child(character_picker)
	ability_label = Label.new()
	ability_label.position = Vector2(250, 90)
	ability_label.add_theme_font_size_override("font_size", 16)
	ui.add_child(ability_label)
	var title := Label.new()
	title.text = "MINI EMPEREUR  •  PARCOURS HORS LIGNE"
	title.position = Vector2(28, 18)
	title.add_theme_font_size_override("font_size", 25)
	ui.add_child(title)
	status_label = Label.new()
	status_label.text = "ÉNERGIE COLLECTÉE : 0/5"
	status_label.position = Vector2(28, 54)
	status_label.add_theme_font_size_override("font_size", 18)
	ui.add_child(status_label)
	fuel_bar = ProgressBar.new()
	fuel_bar.position = Vector2(28, 90)
	fuel_bar.size = Vector2(190, 16)
	fuel_bar.max_value = 100
	fuel_bar.value = fuel
	ui.add_child(fuel_bar)
	progress_bar = ProgressBar.new()
	progress_bar.position = Vector2(28, 112)
	progress_bar.size = Vector2(190, 16)
	progress_bar.max_value = 5
	progress_bar.value = score
	ui.add_child(progress_bar)
	var restart_button := Button.new()
	restart_button.text = "RECOMMENCER"
	restart_button.position = Vector2(1050, 76)
	restart_button.size = Vector2(200, 42)
	restart_button.pressed.connect(_restart_training)
	ui.add_child(restart_button)
	var modes_button := Button.new()
	modes_button.text = "MODES"
	modes_button.position = Vector2(1120, 18)
	modes_button.size = Vector2(130, 48)
	modes_button.pressed.connect(func(): mode_menu.visible = true)
	ui.add_child(modes_button)
	_build_mode_menu(ui)


func _build_mode_menu(parent: Control) -> void:
	mode_menu = Control.new()
	mode_menu.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	parent.add_child(mode_menu)
	var shade := ColorRect.new()
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.color = Color(0.025, 0.045, 0.09, 0.96)
	mode_menu.add_child(shade)
	var panel := PanelContainer.new()
	panel.anchor_left = 0.5
	panel.anchor_top = 0.5
	panel.anchor_right = 0.5
	panel.anchor_bottom = 0.5
	panel.offset_left = -270
	panel.offset_top = -300
	panel.offset_right = 270
	panel.offset_bottom = 300
	mode_menu.add_child(panel)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 10)
	panel.add_child(column)
	var heading := Label.new()
	heading.text = "MINI EMPEREUR"
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.add_theme_font_size_override("font_size", 30)
	column.add_child(heading)
	var subtitle := Label.new()
	subtitle.text = "CHOISIS TON MODE DE JEU"
	subtitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	column.add_child(subtitle)
	_add_mode_button(column, "SOLO HORS LIGNE  •  PARCOURS D’ENTRAÎNEMENT", _start_solo_mode)
	_add_mode_button(column, "CRÉER UNE PARTIE LOCALE", _host_local_mode)
	_add_mode_button(column, "RECHERCHER DES JOUEURS À PROXIMITÉ", _search_local_games)
	var ip_row := HBoxContainer.new()
	lan_ip_input = LineEdit.new()
	lan_ip_input.placeholder_text = "Adresse IP locale (ex. 192.168.1.10)"
	lan_ip_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ip_row.add_child(lan_ip_input)
	var join_ip_button := Button.new()
	join_ip_button.text = "REJOINDRE"
	join_ip_button.pressed.connect(_join_local_ip)
	ip_row.add_child(join_ip_button)
	column.add_child(ip_row)
	var online_button := Button.new()
	online_button.text = "MULTIJOUEUR MONDIAL"
	online_button.disabled = true
	column.add_child(online_button)
	var online_note := Label.new()
	online_note.text = "Internet mondial : serveurs publics et matchmaking à connecter."
	online_note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(online_note)
	mode_status = Label.new()
	mode_status.text = "LAN hors ligne : même Wi-Fi ou hotspot, sans Internet."
	mode_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(mode_status)
	var games_title := Label.new()
	games_title.text = "PARTIES LOCALES TROUVÉES"
	column.add_child(games_title)
	lan_games_box = VBoxContainer.new()
	column.add_child(lan_games_box)
	var close_button := Button.new()
	close_button.text = "FERMER"
	close_button.pressed.connect(func(): mode_menu.visible = false)
	column.add_child(close_button)

func _add_mode_button(parent: VBoxContainer, caption: String, callback: Callable) -> void:
	var button := Button.new()
	button.text = caption
	button.custom_minimum_size = Vector2(0, 48)
	button.pressed.connect(callback)
	parent.add_child(button)

func _start_solo_mode() -> void:
	NetworkManager.leave_game()
	remote_player_states.clear()
	remote_player_targets.clear()
	remote_player_inputs.clear()
	remote_player_velocities.clear()
	remote_jump_states.clear()
	network_scores.clear()
	score = 0
	_load_progress()
	_refresh_score_label()
	mode_menu.visible = false
	if mode_status:
		mode_status.text = "Mode solo : tu peux jouer sans connexion Internet."

func _host_local_mode() -> void:
	NetworkManager.leave_game()
	remote_player_states.clear()
	remote_player_targets.clear()
	remote_player_inputs.clear()
	remote_player_velocities.clear()
	remote_jump_states.clear()
	network_scores.clear()
	score = 0
	_build_collectibles()
	var result: Error = NetworkManager.host_lan_game("MINI EMPEREUR - Partie locale")
	if mode_status:
		mode_status.text = "Création de la partie locale : %s" % error_string(result) if result != OK else "Partie locale hébergée. Les amis doivent rejoindre le même hotspot/Wi-Fi."
	if result == OK:
		network_scores[1] = 0
		_refresh_score_label()
		mode_menu.visible = false

func _search_local_games() -> void:
	for child in lan_games_box.get_children():
		child.queue_free()
	var result: Error = NetworkManager.discover_lan_games()
	if mode_status:
		mode_status.text = "Recherche pendant 6 secondes…" if result == OK else "Recherche impossible : %s" % error_string(result)

func _on_lan_game_found(game: Dictionary) -> void:
	var button := Button.new()
	button.text = "%s  (%d/%d) — %s" % [str(game.get("name", "Partie locale")), int(game.get("players", 1)), int(game.get("max_players", 20)), str(game.get("address", ""))]
	button.pressed.connect(_join_local_game.bind(game))
	lan_games_box.add_child(button)

func _on_lan_discovery_finished(games: Array) -> void:
	if mode_status:
		mode_status.text = "Recherche terminée : %d partie(s) trouvée(s)." % games.size()

func _join_local_game(game: Dictionary) -> void:
	remote_player_states.clear()
	remote_player_targets.clear()
	remote_player_inputs.clear()
	remote_player_velocities.clear()
	remote_jump_states.clear()
	network_scores.clear()
	score = 0
	var result: Error = NetworkManager.join_discovered_game(game)
	if mode_status:
		mode_status.text = "Connexion à la partie locale…" if result == OK else "Connexion impossible : %s" % error_string(result)

func _join_local_ip() -> void:
	remote_player_states.clear()
	remote_player_targets.clear()
	remote_player_inputs.clear()
	remote_player_velocities.clear()
	remote_jump_states.clear()
	network_scores.clear()
	score = 0
	var address := lan_ip_input.text.strip_edges()
	var result: Error = NetworkManager.join_game(address)
	if mode_status:
		mode_status.text = "Connexion à %s…" % address if result == OK else "Adresse invalide ou connexion impossible."

func _on_network_status(message: String) -> void:
	if mode_status:
		mode_status.text = message
	if status_label:
		status_label.text = message
	if message == "Connecté au serveur" and mode_menu:
		mode_menu.visible = false

func _on_character_selected(index: int) -> void:
	var characters := ["Ninja", "Hero", "Soldier", "Spatial"]
	selected_character = characters[index]
	ability_cooldown = 0.0
	ability_duration = 0.0
	shield_duration = 0.0
	if status_label:
		status_label.text = "PERSONNAGE : %s" % selected_character
	_save_progress()

func _activate_ability() -> void:
	if ability_cooldown > 0.0 or player == null:
		return
	ability_cooldown = 7.0
	match selected_character:
		"Ninja":
			player.velocity.x = facing * 950.0
			player.velocity.y = -90.0
			ability_duration = 0.35
		"Hero":
			ability_duration = 3.0
		"Soldier":
			shield_duration = 3.0
		"Spatial":
			ability_duration = 3.0
	if status_label:
		status_label.text = "CAPACITÉ ACTIVÉE : %s" % selected_character

func _add_button(parent: Control, caption: String, offset: Vector2, size: Vector2, action: String, right_side := false) -> void:
	var button := Button.new()
	button.text = caption
	button.size = size
	button.add_theme_font_size_override("font_size", 22)
	button.anchor_top = 1.0
	button.anchor_bottom = 1.0
	if right_side:
		button.anchor_left = 1.0
		button.anchor_right = 1.0
	button.offset_left = offset.x
	button.offset_right = offset.x + size.x
	button.offset_top = offset.y
	button.offset_bottom = offset.y + size.y
	parent.add_child(button)
	match action:
		"left":
			button.button_down.connect(func(): move_left = true)
			button.button_up.connect(func(): move_left = false)
		"right":
			button.button_down.connect(func(): move_right = true)
			button.button_up.connect(func(): move_right = false)
		"jump":
			button.button_down.connect(func(): jump_held = true)
			button.button_up.connect(func(): jump_held = false)
		"jet":
			button.button_down.connect(func(): jet_held = true)
			button.button_up.connect(func(): jet_held = false)
		"ability":
			button.pressed.connect(_activate_ability)

func _draw() -> void:
	draw_rect(Rect2(0, 0, 1280, 720), Color("#101b35"))
	for x in range(0, 1280, 64):
		draw_line(Vector2(x, 0), Vector2(x, 720), Color(0.15, 0.25, 0.42, 0.35), 1.0)
	for y in range(0, 720, 64):
		draw_line(Vector2(0, y), Vector2(1280, y), Color(0.15, 0.25, 0.42, 0.35), 1.0)
	draw_rect(Rect2(0, WORLD_FLOOR, 1280, 95), Color("#263b5c"))
	draw_rect(Rect2(0, WORLD_FLOOR, 1280, 8), Color("#42d9ff"))
	_draw_platform(Vector2(350, 475), Vector2(260, 28))
	_draw_platform(Vector2(790, 390), Vector2(260, 28))
	_draw_platform(Vector2(1080, 500), Vector2(220, 28))
	for orb in energy_orbs:
		draw_circle(orb, 13, Color("#65f2c2"))
		draw_circle(orb, 6, Color("#e8fff8"))
	draw_circle(companion_position, 13, Color("#ffd166"))
	draw_circle(companion_position + Vector2(0, -3), 5, Color("#fff4c2"))
	for peer_id in remote_player_states.keys():
		var remote_pos: Vector2 = remote_player_states[peer_id]
		draw_circle(remote_pos + Vector2(0, -22), 20, Color("#ffd166"))
		draw_rect(Rect2(remote_pos.x - 19, remote_pos.y - 5, 38, 42), Color("#a878d6"))
	if player:
		var p := player.global_position
		if shield_duration > 0.0:
			draw_arc(p + Vector2(0, -8), 49.0, 0.0, TAU, 48, Color("#83f0ff"), 5.0, true)
			draw_circle(p + Vector2(0, -8), 43.0, Color(0.25, 0.82, 1.0, 0.10))
		draw_circle(p + Vector2(0, -22), 20, Color("#61d7ff"))
		draw_rect(Rect2(p.x - 19, p.y - 5, 38, 42), Color("#267cae"))
		if jet_held and fuel > 0:
			draw_colored_polygon(PackedVector2Array([p + Vector2(-10, 28), p + Vector2(0, 58), p + Vector2(10, 28)]), Color("#ff9d42"))

func _draw_platform(pos: Vector2, size: Vector2) -> void:
	draw_rect(Rect2(pos - size / 2, size), Color("#385b83"))
	draw_rect(Rect2(pos - size / 2, Vector2(size.x, 5)), Color("#55d8ff"))
