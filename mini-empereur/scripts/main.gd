extends Node2D
const GRAVITY := 1450.0
const MOVE_SPEED := 390.0
const JUMP_SPEED := -650.0
const JETPACK_FORCE := -1050.0
const WORLD_FLOOR := 625.0
const REMOTE_GROUND_Y := 591.0
var player: CharacterBody2D
var enemy_area: Area2D
var enemy_position := Vector2(1030, 535)
var enemy_hp := 8
var enemy_max_hp := 8
var enemy_fire_timer := 1.0
var enemy_move_timer := 0.0
var move_left := false
var move_right := false
var jump_held := false
var jump_was_held := false
var jet_held := false
var shoot_held := false
var facing := 1.0
var fuel := 100.0
var score := 0
var player_hp := 100
var status_label: Label
var fuel_bar: ProgressBar
var hp_bar: ProgressBar
var shot_cooldown := 0.0
var bot_bullet_scene: Script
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
var remote_player_inputs: Dictionary = {}
var remote_player_velocities: Dictionary = {}
var remote_jump_states: Dictionary = {}
var network_send_timer := 0.0
var network_broadcast_timer := 0.0

func _ready() -> void:
	_build_world()
	_build_player()
	_build_enemy()
	_build_ui()
	NetworkManager.lan_game_found.connect(_on_lan_game_found)
	NetworkManager.lan_discovery_finished.connect(_on_lan_discovery_finished)
	NetworkManager.connection_status.connect(_on_network_status)
	NetworkManager.remote_input_received.connect(_on_remote_input_received)
	NetworkManager.world_state_received.connect(_on_world_state_received)
	multiplayer.peer_disconnected.connect(_on_remote_peer_disconnected)
	queue_redraw()

func _physics_process(delta: float) -> void:
	if player == null: return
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
	if shoot_held: _try_shoot()
	_update_bot(delta)
	if fuel_bar: fuel_bar.value = fuel
	if hp_bar: hp_bar.value = player_hp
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
			var move_dir := float(input_data.get("move", 0.0))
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
			NetworkManager.broadcast_world_state({
				"host": player.global_position,
				"players": players_snapshot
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
	if not remote_player_states.has(peer_id):
		remote_player_states[peer_id] = Vector2(640, 520)
		remote_player_velocities[peer_id] = Vector2.ZERO

func _on_world_state_received(state: Dictionary) -> void:
	if state.has("host"):
		remote_player_states[1] = state["host"]
	var received: Dictionary = state.get("players", {})
	var updated: Dictionary = {}
	for peer_key in received.keys():
		updated[int(peer_key)] = received[peer_key]
	remote_player_states = updated
	if state.has("host"):
		remote_player_states[1] = state["host"]

func _on_remote_peer_disconnected(peer_id: int) -> void:
	remote_player_inputs.erase(peer_id)
	remote_player_states.erase(peer_id)
	remote_player_velocities.erase(peer_id)
	remote_jump_states.erase(peer_id)

func _process(delta: float) -> void:
	shot_cooldown = maxf(0.0, shot_cooldown - delta)

func _try_shoot() -> void:
	if shot_cooldown > 0.0: return
	shot_cooldown = 0.22
	_spawn_projectile(player.global_position + Vector2(32.0 * facing, -18.0), facing, true)

func _spawn_projectile(pos: Vector2, direction: float, from_player: bool) -> void:
	var bullet := Area2D.new()
	bullet.position = pos
	bullet.set_script(load("res://scripts/projectile.gd"))
	bullet.set("direction", direction)
	bullet.set("from_player", from_player)
	if from_player:
		bullet.area_entered.connect(_on_player_bullet_hit.bind(bullet))
	else:
		bullet.body_entered.connect(_on_bot_bullet_hit)
	add_child(bullet)

func _on_player_bullet_hit(area: Area2D, bullet: Area2D) -> void:
	if area == enemy_area:
		enemy_hp -= 1
		if enemy_hp <= 0:
			score += 1
			enemy_hp = enemy_max_hp
			enemy_position = Vector2(randf_range(600.0, 1160.0), 535.0)
			enemy_area.position = enemy_position
		if status_label: status_label.text = "BOT TOUCHÉ  •  SCORE : %d  •  BOT : %d/%d" % [score, enemy_hp, enemy_max_hp]
	bullet.queue_free()

func _on_bot_bullet_hit(body: Node2D) -> void:
	if body == player:
		player_hp = maxi(0, player_hp - (2 if shield_duration > 0.0 else 8))
		if player_hp == 0:
			player_hp = 100
			player.position = Vector2(170, 520)
			if status_label: status_label.text = "RETOUR AU COMBAT  •  SCORE : %d" % score

func _update_bot(delta: float) -> void:
	if enemy_area == null or player == null: return
	enemy_move_timer += delta
	enemy_fire_timer -= delta
	var dx := player.global_position.x - enemy_position.x
	if absf(dx) > 110.0:
		enemy_position.x += signf(dx) * 105.0 * delta
	enemy_position.x = clampf(enemy_position.x, 540.0, 1210.0)
	enemy_area.position = enemy_position
	if enemy_fire_timer <= 0.0:
		enemy_fire_timer = 1.7
		_spawn_projectile(enemy_position + Vector2(-30.0 if dx < 0 else 30.0, -16.0), -1.0 if dx < 0 else 1.0, false)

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

func _build_enemy() -> void:
	enemy_area = Area2D.new()
	enemy_area.position = enemy_position
	enemy_area.collision_layer = 2
	enemy_area.collision_mask = 0
	var shape := CollisionShape2D.new()
	var circle := CircleShape2D.new()
	circle.radius = 30
	shape.shape = circle
	enemy_area.add_child(shape)
	add_child(enemy_area)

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
	_add_button(ui, "TIR", Vector2(-108, -112), Vector2(82, 82), "shoot", true)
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
	title.text = "MINI EMPEREUR  •  ENTRAÎNEMENT IA"
	title.position = Vector2(28, 18)
	title.add_theme_font_size_override("font_size", 25)
	ui.add_child(title)
	status_label = Label.new()
	status_label.text = "BOT : 8/8  •  SCORE : 0"
	status_label.position = Vector2(28, 54)
	status_label.add_theme_font_size_override("font_size", 18)
	ui.add_child(status_label)
	fuel_bar = ProgressBar.new()
	fuel_bar.position = Vector2(28, 90)
	fuel_bar.size = Vector2(190, 16)
	fuel_bar.max_value = 100
	fuel_bar.value = fuel
	ui.add_child(fuel_bar)
	hp_bar = ProgressBar.new()
	hp_bar.position = Vector2(28, 112)
	hp_bar.size = Vector2(190, 16)
	hp_bar.max_value = 100
	hp_bar.value = player_hp
	ui.add_child(hp_bar)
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
	_add_mode_button(column, "SOLO HORS LIGNE  •  CONTRE LES BOTS", _start_solo_mode)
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
	mode_menu.visible = false
	if mode_status:
		mode_status.text = "Mode solo : tu peux jouer sans connexion Internet."

func _host_local_mode() -> void:
	var result: Error = NetworkManager.host_lan_game("MINI EMPEREUR - Partie locale")
	if mode_status:
		mode_status.text = "Création de la partie locale : %s" % error_string(result) if result != OK else "Partie locale hébergée. Les amis doivent rejoindre le même hotspot/Wi-Fi."
	if result == OK:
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
	var result: Error = NetworkManager.join_discovered_game(game)
	if mode_status:
		mode_status.text = "Connexion à la partie locale…" if result == OK else "Connexion impossible : %s" % error_string(result)

func _join_local_ip() -> void:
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
		"shoot":
			button.button_down.connect(func(): shoot_held = true)
			button.button_up.connect(func(): shoot_held = false)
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
	draw_circle(enemy_position + Vector2(0, -18), 25, Color("#ffb347"))
	draw_rect(Rect2(enemy_position.x - 24, enemy_position.y + 5, 48, 48), Color("#d66b43"))
	draw_circle(enemy_position + Vector2(-9, -20), 4, Color.WHITE)
	draw_circle(enemy_position + Vector2(9, -20), 4, Color.WHITE)
	draw_rect(Rect2(enemy_position.x - 28, enemy_position.y - 54, 56, 6), Color("#563c46"))
	draw_rect(Rect2(enemy_position.x - 28, enemy_position.y - 54, 56.0 * float(enemy_hp) / float(enemy_max_hp), 6), Color("#ff6961"))
	for peer_id in remote_player_states.keys():
		var remote_pos: Vector2 = remote_player_states[peer_id]
		draw_circle(remote_pos + Vector2(0, -22), 20, Color("#ffd166"))
		draw_rect(Rect2(remote_pos.x - 19, remote_pos.y - 5, 38, 42), Color("#a878d6"))
	if player:
		var p := player.global_position
		draw_circle(p + Vector2(0, -22), 20, Color("#61d7ff"))
		draw_rect(Rect2(p.x - 19, p.y - 5, 38, 42), Color("#267cae"))
		draw_rect(Rect2(p.x + facing * 10, p.y - 2, facing * 29, 9), Color("#d5f7ff"))
		if jet_held and fuel > 0:
			draw_colored_polygon(PackedVector2Array([p + Vector2(-10, 28), p + Vector2(0, 58), p + Vector2(10, 28)]), Color("#ff9d42"))

func _draw_platform(pos: Vector2, size: Vector2) -> void:
	draw_rect(Rect2(pos - size / 2, size), Color("#385b83"))
	draw_rect(Rect2(pos - size / 2, Vector2(size.x, 5)), Color("#55d8ff"))
