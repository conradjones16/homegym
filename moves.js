/* Moves and the 6-week plan. Plain data, no code from anywhere else.
   kind: tg = glideboard (level + added lb), db = dumbbell (lb), bw = body weight, cardio, stretch.
   unit: reps or sec. need: attachment used by a Total Gym move. swap: other moves to use instead. */
'use strict';
(function (root) {
  const M = {};
  function add(id, name, kind, how, extra) {
    M[id] = Object.assign({ id, name, kind, how, unit: 'reps', need: '', swap: [] }, extra || {});
  }
  const CABLE = 'Sit or lie with your feet on the floor first. Hold both handles before you move into place. ';
  const BOARD = 'Unhook the arm cable from under the board. Put the squat stand on. ';

  /* Total Gym moves (sources are listed with the project, names follow Total Gym). */
  add('press_wide', 'Chest Press Wide Grip', 'tg', CABLE + 'Lie on the glideboard. Hold the handles with a wide grip. Press away from your chest. Do not lock your elbows. Come back slowly.', { swap: ['db_press', 'pushup_floor'], level: 2 });
  add('press_seated', 'Seated Chest Press', 'tg', CABLE + 'Sit on the glideboard. Press both handles forward from your chest. Come back slowly. See your flip chart for the sitting position.', { swap: ['db_press', 'press_wide'], level: 2 });
  add('fly', 'Chest Flys', 'tg', CABLE + 'Lie on the glideboard with arms above your chest. Open your arms in a wide arc. Keep the same small elbow bend. Bring them back together.', { swap: ['db_fly', 'press_wide'], level: 2 });
  add('fly_incline', 'Incline Chest Fly', 'tg', CABLE + 'Lie on the glideboard. Sweep your arms together on an upward path. Your hands meet over your collarbones.', { swap: ['db_fly', 'fly'], level: 2 });
  add('hug', 'Hug A Tree', 'tg', CABLE + 'Sit on the glideboard. Bring your arms together in a wide arc, as if you hug a big tree. Keep soft elbows.', { swap: ['db_fly', 'fly'], level: 2 });
  add('pushup_board', 'Incline Push Ups', 'tg', 'Put your hands on the board. Keep your body straight from head to heels. Lower your chest, then push back. Hold the board still before you start.', { swap: ['pushup_floor', 'db_press'], level: 4, nosuggest: true });
  add('pullover', 'Pullovers', 'tg', CABLE + 'Lie on the glideboard. Sweep your arms from over your head toward your hips. Keep your arms long with a soft elbow.', { swap: ['db_row', 'pulldown'], level: 2 });
  add('pulldown', 'Pulldowns', 'tg', CABLE + 'Sit or lie back on the glideboard. Pull the handles down from over your head toward your upper chest. Stop at your collarbones.', { swap: ['db_row', 'pullover'], level: 3 });
  add('cross_row', 'Cross Cable Rows', 'tg', CABLE + 'Cross the cables. Each hand holds the other side handle. Pull toward your body and draw your shoulder blades together.', { swap: ['db_row', 'kneel_row'], level: 3 });
  add('kneel_row', 'Kneeling Rows', 'tg', 'Kneel on the glideboard with a handle in each hand. Keep your body steady. Pull toward your ribs. Get on and off with care.', { swap: ['db_row', 'cross_row'], level: 2 });
  add('high_kneel_row', 'High Kneeling Rows', 'tg', 'Kneel tall on the glideboard. Keep your hips tall. Pull the handles toward your ribs. Get on and off with care.', { swap: ['db_row', 'cross_row'], level: 2 });
  add('rev_fly', 'Reverse Fly', 'tg', CABLE + 'Sit on the glideboard with arms straight out in front. Sweep your arms out to the sides. Keep soft elbows.', { swap: ['db_rev_fly', 'cross_row'], level: 2 });
  add('curl', 'Seated Biceps Curl', 'tg', CABLE + 'Sit tall. Curl both handles toward your shoulders. Keep your elbows close to your sides.', { swap: ['db_curl'], level: 2 });
  add('oh_press', 'Overhead Presses', 'tg', CABLE + 'Sit or lie back on the glideboard. Press the handles over your head. Keep your body steady. Stop just short of locked elbows.', { swap: ['db_ohp'], level: 1 });
  add('pull_crunch', 'Pullover with Crunch', 'tg', CABLE + 'Lie on the glideboard. Sweep your arms down as you curl your shoulders up. Breathe out as you curl. See your flip chart for the start position.', { swap: ['dead_bug', 'crunch'], level: 2 });
  add('torso_rot', 'Kneeling Torso Rotations', 'tg', 'Kneel on the glideboard and hold the cable. Keep your hips square. Turn your upper body slowly. Do the same reps on each side.', { swap: ['bird_dog', 'dead_bug'], level: 2 });
  add('squat', 'Squats', 'tg', BOARD + 'Lie back on the glideboard with both feet on the stand. Bend your knees, then push back up. Do not lock your knees. Hands stay on the sides of the board, never under it.', { need: 'squat stand', swap: ['db_goblet', 'sit_stand'], level: 3 });
  add('squat_one', 'Single Leg Squats', 'tg', BOARD + 'Lie back on the glideboard with one foot on the stand. Bend the knee, then push back up. Do both legs. Hands stay on the sides of the board.', { need: 'squat stand', swap: ['db_lunge', 'db_stepup'], level: 2 });
  add('calf_tg', 'Calf Raises', 'tg', BOARD + 'Put the balls of your feet on the stand. Raise your heels, then lower them with control.', { need: 'squat stand', swap: ['db_calf'], level: 3 });
  add('leg_curl', 'Leg Curls', 'tg', 'Fit the leg pulley and ankle cuff. Lie on the glideboard. Bend your knees to bring your heels toward your seat. Keep your hips still. Straighten slowly.', { need: 'leg pulley', swap: ['bridge', 'db_rdl'], level: 2 });
  add('hip_ext', 'Hip Extensions', 'tg', 'Fit the leg pulley and ankle cuff. Get into the position on your flip chart. Move one leg back against the cable. Do not arch your lower back. Do both legs.', { need: 'leg pulley', swap: ['bridge_one', 'db_rdl'], level: 2 });
  add('easy_squats', 'Easy Squats (steady)', 'tg', BOARD + 'Do smooth, easy squats without a stop. Keep a pace where you can still talk. Stop and rest when you want.', { unit: 'sec', need: 'squat stand', swap: ['march', 'walk'], level: 1, nosuggest: true });

  /* Dumbbell and body weight moves. */
  add('db_press', 'Dumbbell Floor Press', 'db', 'Lie on the floor, knees bent. Press the dumbbells up over your chest. Lower until your upper arms touch the floor.', { swap: ['pushup_floor', 'press_wide'] });
  add('db_fly', 'Dumbbell Floor Fly', 'db', 'Lie on the floor. Start with dumbbells over your chest, elbows soft. Open your arms until your upper arms touch the floor. Come back up.', { swap: ['fly', 'db_press'] });
  add('db_row', 'One-Arm Dumbbell Row', 'db', 'Put one hand on a sturdy bench or chair. Keep your back flat. Pull the dumbbell to your hip. Do both arms. Log the weight of one dumbbell.', { swap: ['cross_row', 'pulldown'] });
  add('db_rev_fly', 'Dumbbell Reverse Fly', 'db', 'Sit on the edge of a chair and lean forward, back flat. Lift light dumbbells out to the sides. Lower slowly.', { swap: ['rev_fly', 'db_row'] });
  add('db_curl', 'Dumbbell Curl', 'db', 'Stand or sit tall. Curl the dumbbells up. Keep your elbows by your sides.', { swap: ['curl'] });
  add('db_ohp', 'Dumbbell Shoulder Press', 'db', 'Sit on a sturdy chair. Press the dumbbells up. Keep your ribs down and keep breathing.', { swap: ['oh_press'] });
  add('db_goblet', 'Goblet Squat', 'db', 'Hold one dumbbell at your chest. Sit your hips back and down, as far as is comfortable. Stand up. A chair behind you helps.', { swap: ['squat', 'sit_stand'] });
  add('db_rdl', 'Dumbbell Romanian Deadlift', 'db', 'Stand with soft knees. Push your hips back and slide the dumbbells down your thighs. Keep your back flat. Stand tall again. Log the weight of one dumbbell.', { swap: ['bridge', 'leg_curl'] });
  add('db_lunge', 'Reverse Lunge', 'db', 'Step one foot back and lower gently. Push through the front heel to stand. Hold a wall if you need it. Use no weight (0) at first. Do both legs.', { swap: ['squat_one', 'db_stepup'] });
  add('db_stepup', 'Low Step-Up', 'db', 'Use a low, sturdy step that cannot slide. Step up with one foot, stand tall, step down with control. Do both legs. Use 0 lb if you like.', { swap: ['db_lunge', 'sit_stand'] });
  add('db_calf', 'Standing Calf Raise', 'db', 'Hold a wall or chair. Raise your heels, then lower them slowly. Use 0 lb if you like.', { swap: ['calf_tg'] });
  add('bridge', 'Glute Bridge', 'db', 'Lie on your back, knees bent. Squeeze your seat and lift your hips. Lower slowly. Rest a dumbbell across your hips if you like, or log 0.', { swap: ['db_rdl', 'hip_ext'] });
  add('bridge_one', 'Single Leg Glute Bridge', 'bw', 'Lie on your back, one foot on the floor and the other leg up or bent. Lift your hips, then lower slowly. Do both sides.', { swap: ['bridge'] });
  add('side_leg', 'Side-Lying Leg Raise', 'bw', 'Lie on your side. Lift the top leg with toes forward. Lower slowly. Do both sides.', { swap: ['bridge'] });
  add('sit_stand', 'Sit to Stand', 'bw', 'Sit on a sturdy chair. Stand up without a push from your hands if you can. Sit down slowly.', { swap: ['db_goblet'] });
  add('pushup_floor', 'Push-Up (wall or counter)', 'bw', 'Put your hands on a wall or a solid counter. Keep your body straight. Bend your elbows, then push away.', { swap: ['pushup_board', 'db_press'] });
  add('dead_bug', 'Dead Bug', 'bw', 'Lie on your back, arms up, knees bent over hips. Lower one arm and the other leg slowly. Keep your lower back down. Keep breathing. Count each side.', { swap: ['bird_dog', 'pull_crunch'] });
  add('bird_dog', 'Bird Dog', 'bw', 'On hands and knees. Reach one arm and the other leg out, then bring them back. No long hold. Keep breathing. Count each side.', { swap: ['dead_bug'] });
  add('crunch', 'Small Crunch', 'bw', 'Lie on your back, knees bent. Lift your shoulders a little as you breathe out. Lower slowly.', { swap: ['dead_bug'] });

  /* Cardio. */
  add('walk', 'Brisk Walk or Easy Bike', 'cardio', 'Walk outdoors or indoors, or use any bike or walker you have. Go easy to moderate: you can talk in full sentences.', { unit: 'sec', swap: ['march', 'side_step'] });
  add('march', 'March in Place', 'cardio', 'March tall and swing your arms. Lift your knees higher for more work. You can still talk.', { unit: 'sec', swap: ['walk', 'side_step'] });
  add('step_cardio', 'Easy Step-Ups', 'cardio', 'Use a low, sturdy step that cannot slide. Step up and down at a calm pace. Change the lead foot halfway.', { unit: 'sec', swap: ['march', 'side_step'] });
  add('side_step', 'Side Steps with Arm Reach', 'cardio', 'Step side to side and reach your arms up or out. Keep it smooth. You can still talk.', { unit: 'sec', swap: ['march', 'walk'] });
  add('punch', 'March and Punch', 'cardio', 'March in place and punch forward gently. Do not lock your elbows. You can still talk.', { unit: 'sec', swap: ['march', 'side_step'] });

  const WARM = [
    ['March in place or easy walk', '2 minutes'],
    ['Arm circles, forward and back', '10 each way'],
    ['Sit to stand from a chair', '10 reps'],
    ['Hip circles and ankle rolls', '8 each way'],
    ['One light set of your first move', '10 easy reps'],
  ];
  const COOL = [
    ['Slow walk until breathing is normal', '2 minutes'],
    ['Chest stretch (arms open, gentle)', '30 seconds, keep breathing'],
    ['Toe touch stretch (soft knees, only as far as is comfortable)', '30 seconds, keep breathing'],
    ['Thigh and calf stretch, holding a wall', '30 seconds each side'],
  ];

  /* Plan rows: [move, role, sets (full weeks), low, high]. role: main, acc, cardio. For cardio, low = seconds per set. */
  const PLAN = {
    him: {
      rest: 60,
      days: [
        { id: 'A', name: 'Day A: Chest and back', moves: [['press_wide', 'main', 3, 8, 12], ['cross_row', 'main', 3, 10, 12], ['fly_incline', 'main', 3, 10, 12], ['pulldown', 'main', 3, 10, 12], ['squat', 'acc', 2, 10, 15], ['dead_bug', 'acc', 2, 8, 12], ['walk', 'cardio', 1, 360]] },
        { id: 'B', name: 'Day B: Back and chest', moves: [['kneel_row', 'main', 3, 10, 12], ['press_seated', 'main', 3, 8, 12], ['rev_fly', 'main', 3, 10, 12], ['fly', 'main', 3, 10, 12], ['db_rdl', 'acc', 2, 10, 12], ['pull_crunch', 'acc', 2, 8, 12], ['step_cardio', 'cardio', 4, 90]] },
        { id: 'C', name: 'Day C: Chest and back', moves: [['db_press', 'main', 3, 8, 12], ['db_row', 'main', 3, 8, 12], ['pushup_board', 'main', 3, 8, 12], ['pullover', 'main', 3, 10, 12], ['db_goblet', 'acc', 2, 10, 12], ['torso_rot', 'acc', 2, 8, 10], ['punch', 'cardio', 4, 90]] },
        { id: 'D', name: 'Day D: Easy extra (optional)', optional: true, moves: [['hug', 'main', 3, 12, 15], ['high_kneel_row', 'main', 3, 10, 12], ['leg_curl', 'acc', 2, 10, 15], ['curl', 'acc', 2, 10, 12], ['bird_dog', 'acc', 2, 8, 10], ['walk', 'cardio', 1, 720]] },
      ],
    },
    her: {
      rest: 45,
      days: [
        { id: 'A', name: 'Day A: Legs and cardio', moves: [['squat', 'main', 3, 12, 15], ['db_rdl', 'main', 3, 10, 12], ['bridge', 'main', 3, 12, 15], ['press_wide', 'acc', 2, 10, 12], ['cross_row', 'acc', 2, 10, 12], ['walk', 'cardio', 1, 360], ['step_cardio', 'cardio', 3, 90], ['punch', 'cardio', 3, 60]] },
        { id: 'B', name: 'Day B: Glutes and cardio', moves: [['db_lunge', 'main', 3, 8, 12], ['hip_ext', 'main', 3, 10, 15], ['squat_one', 'main', 3, 8, 12], ['pulldown', 'acc', 2, 10, 12], ['oh_press', 'acc', 2, 10, 12], ['march', 'cardio', 2, 150], ['side_step', 'cardio', 3, 90], ['easy_squats', 'cardio', 3, 60]] },
        { id: 'C', name: 'Day C: Legs and cardio', moves: [['db_goblet', 'main', 3, 10, 12], ['leg_curl', 'main', 3, 10, 15], ['side_leg', 'main', 2, 12, 15], ['calf_tg', 'main', 2, 12, 20], ['rev_fly', 'acc', 2, 10, 12], ['curl', 'acc', 2, 10, 12], ['walk', 'cardio', 1, 360], ['punch', 'cardio', 4, 90]] },
        { id: 'D', name: 'Day D: Easy extra (optional)', optional: true, moves: [['bridge', 'main', 3, 12, 15], ['db_stepup', 'main', 3, 10, 12], ['side_leg', 'main', 3, 12, 15], ['pushup_floor', 'acc', 2, 8, 12], ['dead_bug', 'acc', 2, 8, 12], ['walk', 'cardio', 1, 720]] },
      ],
    },
  };

  root.HG = root.HG || {};
  Object.assign(root.HG, { MOVES: M, PLAN, WARM, COOL });
})(typeof window !== 'undefined' ? window : globalThis);
