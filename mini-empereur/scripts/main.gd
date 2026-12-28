extends Node2D
const GRAVITY := 1450.0
const MOVE_SPEED := 390.0
const JUMP_SPEED := -650.0
const JETPACK_FORCE := -1050.0
const WORLD_FLOOR := 625.0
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

func _ready() -> void:
	_build_world()
	_build_player()
	_build_enemy()
	_build_ui()
	queue_redraw()

func _physics_process(delta: float) -> void:
	if player == null: return
	var direction := float(move_right) - float(move_left)
	if direction != 0.0: facing = sign(direction)
	var speed_multiplier := 1.0
	if selected_character == "Hero" and ability_duration > 0.0:
		speed_multiplier = 1.55
	player.velocity.x = direction * MOVE_SPEED * speed_multiplier
	var gravity_multiplier := 0.55 if selected_character == "Spatial" and ability_duration > 0.0 else 1.0
	if not player.is_on_floor():
		player.velocity.y += GRAVITY * gravity_multiplier * delta
	elif jump_held:
		player.velocity.y = JUMP_SPEED
	if jet_held and fuel > 0.0:
		player.velocity.y = maxf(player.velocity.y + JETPACK_FORCE * delta, -540.0)
		fuel = maxf(0.0, fuel - 34.0 * delta)
	else:
		fuel = minf(100.0, fuel + 15.0 * delta)
	player.move_and_slide()
	player.global_position.x = clampf(player.global_position.x, 35.0, 1245.0)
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
