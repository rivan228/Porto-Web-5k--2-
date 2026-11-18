<?php
// Simple PHP calculator supporting addition, subtraction, multiplication, division
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $num1 = floatval($_POST['num1'] ?? 0);
    $num2 = floatval($_POST['num2'] ?? 0);
    $op = $_POST['op'] ?? '+';
    switch ($op) {
        case '+': $result = $num1 + $num2; break;
        case '-': $result = $num1 - $num2; break;
        case '*': $result = $num1 * $num2; break;
        case '/': $result = $num2 != 0 ? $num1 / $num2 : 'Error (division by zero)'; break;
        default: $result = 'Invalid operator';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>PHP Calculator</title>
    <style>
        body {font-family: Arial, sans-serif; background:#f5f5f5; display:flex; align-items:center; justify-content:center; height:100vh;}
        .calc {background:white; padding:20px; border-radius:8px; box-shadow:0 2px 4px rgba(0,0,0,0.1);}
        input, select {margin:5px;}
    </style>
</head>
<body>
    <div class="calc">
        <h2>Simple Calculator</h2>
        <form method="POST">
            <input type="number" step="any" name="num1" placeholder="First number" required>
            <select name="op">
                <option value="+">+</option>
                <option value="-">-</option>
                <option value="*">*</option>
                <option value="/">/</option>
            </select>
            <input type="number" step="any" name="num2" placeholder="Second number" required>
            <button type="submit">Calculate</button>
        </form>
        <?php if (isset($result)) { ?>
            <p><strong>Result:</strong> <?php echo $result; ?></p>
        <?php } ?>
    </div>
</body>
</html>