extends Area2D
var direction := 1.0
var speed := 900.0
var life := 1.6
func _ready() -> void:
	var collision := CollisionShape2D.new()
	var circle := CircleShape2D.new()
	circle.radius = 8
	collision.shape = circle
	add_child(collision)
	body_entered.connect(_on_body_entered)
func _physics_process(delta: float) -> void:
	position.x += direction * speed * delta
	life -= delta
	if life <= 0: queue_free()
	queue_redraw()
func _draw() -> void:
	draw_circle(Vector2.ZERO, 7, Color("#ffe16b"))
	draw_circle(Vector2.ZERO, 3, Color.WHITE)
func _on_body_entered(body: Node2D) -> void:
	if body is StaticBody2D: queue_free()
