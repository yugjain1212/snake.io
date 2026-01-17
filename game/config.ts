export const GAME_CONFIG = {
  WORLD_WIDTH: 3000,
  WORLD_HEIGHT: 3000,
  INITIAL_SNAKE_LENGTH: 10,
  SNAKE_WIDTH: 20, // Radius implies width/2 roughly
  SNAKE_SPEED_NORMAL: 4,
  SNAKE_SPEED_BOOST: 8,
  TURN_SPEED: 0.15,
  FOOD_RADIUS: 6,
  FOOD_VALUE: 1,
  FOOD_COUNT: 400,
  BOT_COUNT: 15,
  PATH_RESOLUTION: 4, // Distance between stored path points
  SEGMENT_DISTANCE: 6, // Distance between visible segments
  BOOST_COST_RATE: 5, // Frames per length decrement
  COLORS: [
    '#EF4444', // Red 500
    '#F97316', // Orange 500
    '#EAB308', // Yellow 500
    '#22C55E', // Green 500
    '#06B6D4', // Cyan 500
    '#3B82F6', // Blue 500
    '#A855F7', // Purple 500
    '#EC4899', // Pink 500
  ]
};