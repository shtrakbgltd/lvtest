<?php
session_start();

// Editable parameter: page instructions
$pageInstructions = "Please indicate how much you agree or disagree with the following statements.";

// Define questions and their властивості
$questions = [
    // Primary Psychopathy (PP)
    ["id" => "q1PP", "text" => "Success is based on survival of the fittest; I am not concerned about the losers.", "reverse" => false],
    ["id" => "q2PP", "text" => "For me, what's right is whatever I can get away with.", "reverse" => false],
    ["id" => "q3PP", "text" => "In today's world, I feel justified in doing anything I can get away with to succeed.", "reverse" => false],
    ["id" => "q4PP", "text" => "My main purpose in life is getting as many goodies as I can.", "reverse" => false],
    ["id" => "q5PP", "text" => "Making a lot of money is my most important goal.", "reverse" => false],
    ["id" => "q6PP", "text" => "I let others worry about higher values; my main concern is with the bottom line.", "reverse" => false],
    ["id" => "q7PP", "text" => "People who are stupid enough to get ripped off usually deserve it.", "reverse" => false],
    ["id" => "q8PP", "text" => "Looking out for myself is my top priority.", "reverse" => false],
    ["id" => "q9PP", "text" => "I tell other people what they want to hear so that they will do what I want them to do.", "reverse" => false],
    ["id" => "q10RPP", "text" => "I would be upset if my success came at someone else's expense.", "reverse" => true],
    ["id" => "q11PP", "text" => "I often admire a really clever scam.", "reverse" => false],
    ["id" => "q12RPP", "text" => "I make a point of trying not to hurt others in pursuit of my goals.", "reverse" => true],
    ["id" => "q13PP", "text" => "I enjoy manipulating other people's feelings.", "reverse" => false],
    ["id" => "q14RPP", "text" => "I feel bad if my words or actions cause someone else to feel emotional pain.", "reverse" => true],
    ["id" => "q15RPP", "text" => "Even if I were trying very hard to sell something, I wouldn't lie about it.", "reverse" => true],
    ["id" => "q16RPP", "text" => "Cheating is not justified because it is unfair to others.", "reverse" => true],
    // Secondary Psychopathy (SP)
    ["id" => "q17SP", "text" => "I find myself in the same kinds of trouble, time after time.", "reverse" => false],
    ["id" => "q18SP", "text" => "I am often bored.", "reverse" => false],
    ["id" => "q19RSP", "text" => "I find that I am able to pursue one goal for a long time.", "reverse" => true],
    ["id" => "q20SP", "text" => "I don't plan anything very far in advance.", "reverse" => false],
    ["id" => "q21SP", "text" => "I quickly lose interest in tasks I start.", "reverse" => false],
    ["id" => "q22SP", "text" => "Most of my problems are due to the fact that other people just don't understand me.", "reverse" => false],
    ["id" => "q23RSP", "text" => "Before I do anything, I carefully consider the possible consequences.", "reverse" => true],
    ["id" => "q24SP", "text" => "I have been in a lot of shouting matches with other people.", "reverse" => false],
    ["id" => "q25SP", "text" => "When I get frustrated, I often 'let off steam' by blowing my top.", "reverse" => false],
    ["id" => "q26SP", "text" => "Love is overrated.", "reverse" => false],
];

// Define survey pages (matching original structure)
$surveyPages = [
    ["q1PP", "q2PP", "q3PP"],
    ["q4PP", "q5PP", "q6PP"],
    ["q7PP", "q8PP", "q9PP"],
    ["q10RPP", "q11PP", "q12RPP"],
    ["q13PP", "q14RPP", "q15RPP"],
    ["q16RPP", "q17SP", "q18SP"],
    ["q19RSP", "q20SP", "q21SP"],
    ["q22SP", "q23RSP", "q24SP"],
    ["q25SP", "q26SP"],
];

// Initialize session variables
if (!isset($_SESSION['page'])) {
    $_SESSION['page'] = 0;
    $_SESSION['responses'] = [];
    $_SESSION['latencies'] = [];
    $_SESSION['startTime'] = microtime(true);
    $_SESSION['subjectId'] = uniqid();
    $_SESSION['completed'] = 0;
}

// Handle form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $currentPage = $_SESSION['page'];
    $pageStartTime = isset($_SESSION['pageStartTime']) ? $_SESSION['pageStartTime'] : microtime(true);
    $latency = (microtime(true) - $pageStartTime) * 1000; // Latency in ms

    // Store responses and latency
    foreach ($surveyPages[$currentPage] as $qId) {
        if (isset($_POST[$qId])) {
            $_SESSION['responses'][$qId] = $_POST[$qId];
            $_SESSION['latencies'][$qId] = $latency;
        }
    }

    // Navigation logic
    if (isset($_POST['next']) && $currentPage < count($surveyPages) - 1) {
        $_SESSION['page']++;
    } elseif (isset($_POST['back']) && $currentPage > 0) {
        $_SESSION['page']--;
    } elseif (isset($_POST['finish']) && $currentPage == count($surveyPages) - 1) {
        // Calculate scores
        $ppScore = 0;
        $spScore = 0;
        $responseValues = [
            "Disagree strongly" => 1,
            "Disagree somewhat" => 2,
            " Agree somewhat" => 3,
            " Agree strongly" => 4
        ];
        $reverseValues = [
            "Disagree strongly" => 4,
            "Disagree somewhat" => 3,
            " Agree somewhat" => 2,
            " Agree strongly" => 1
        ];

        foreach ($questions as $q) {
            $qId = $q['id'];
            if (isset($_SESSION['responses'][$qId])) {
                $response = $_SESSION['responses'][$qId];
                $value = $q['reverse'] ? $reverseValues[$response] : $responseValues[$response];
                if (strpos($qId, 'PP') !== false) {
                    $ppScore += $value;
                } else {
                    $spScore += $value;
                }
            }
        }
        $totalScore = $ppScore + $spScore;

        // Save raw data
        $rawData = [
            "date" => date("Y-m-d"),
            "time" => date("H:i:s"),
            "subject" => $_SESSION['subjectId'],
            "group" => "default",
            "session" => session_id(),
        ];
        foreach ($_SESSION['responses'] as $qId => $response) {
            $rawData["{$qId}_response"] = $responseValues[$response] ?? ($reverseValues[$response] ?? $response);
            $rawData["{$qId}_latency"] = $_SESSION['latencies'][$qId];
        }
        file_put_contents("lsrp_raw.txt", json_encode($rawData) . PHP_EOL, FILE_APPEND);

        // Save summary data
        $summaryData = [
            "inquisit_version" => "PHP_Emulated",
            "platform" => php_uname('s'),
            "startDate" => date("Y-m-d", $_SESSION['startTime']),
            "startTime" => date("H:i:s", $_SESSION['startTime']),
            "subjectId" => $_SESSION['subjectId'],
            "groupId" => "default",
            "sessionId" => session_id(),
            "elapsedTime" => (microtime(true) - $_SESSION['startTime']) * 1000,
            "completed" => 1,
            "total" => $totalScore,
            "pp" => $ppScore,
            "sp" => $spScore
        ];
        file_put_contents("lsrp_summary.txt", json_encode($summaryData) . PHP_EOL, FILE_APPEND);

        $_SESSION['completed'] = 1;
        // Display results
        echo "<!DOCTYPE html>
<html lang='en'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>LSRP Results</title>
    <link href='https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css' rel='stylesheet'>
</head>
<body class='bg-gray-100 flex items-center justify-center h-screen'>
    <div class='bg-white p-6 rounded shadow-md w-full max-w-md text-center'>
        <h1 class='text-2xl font-bold mb-4'>LSRP Results</h1>
        <p><strong>Total Score:</strong> $totalScore (Range: 26–104)</p>
        <p><strong>Primary Psychopathy (PP):</strong> $ppScore (Range: 16–64)</p>
        <p><strong>Secondary Psychopathy (SP):</strong> $spScore (Range: 10–40)</p>
        <p class='mt-4'>Thank you for completing the survey!</p>
    </div>
</body>
</html>";
        session_destroy();
        exit;
    }
    $_SESSION['pageStartTime'] = microtime(true);
}

// Render current page
$currentPage = $_SESSION['page'];
$required = array_fill_keys($surveyPages[$currentPage], true);
$missingFields = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['next'])) {
    foreach ($surveyPages[$currentPage] as $qId) {
        if (!isset($_POST[$qId])) {
            $required[$qId] = false;
            $missingFields[] = $qId;
        }
    }
}

// Calculate progress
$totalPages = count($surveyPages);
$progress = round(($currentPage + 1) / $totalPages * 100, 2);
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LSRP Survey</title>
    <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
</head>
<body class="bg-gray-100 flex items-center justify-center h-screen">
    <div class="bg-white p-6 rounded shadow-md w-full max-w-2xl">
        <h1 class="text-2xl font-bold mb-4">Levenson's Self-Report Psychopathy Scale</h1>
        <p class="mb-4"><?php echo htmlspecialchars($pageInstructions); ?></p>
        <!-- Progress Bar -->
        <div class="mb-6">
            <div class="w-full bg-gray-200 rounded-full h-4">
                <div class="bg-blue-500 h-4 rounded-full" style="width: <?php echo $progress; ?>%"></div>
            </div>
            <p class="text-sm text-gray-600 mt-1">Progress: <?php echo $progress; ?>% (Page <?php echo $currentPage + 1; ?> of <?php echo $totalPages; ?>)</p>
        </div>
        <?php if (!empty($missingFields)): ?>
            <p class="text-red-500 mb-4">Please answer all questions before proceeding.</p>
        <?php endif; ?>
        <form method="POST" action="">
            <?php foreach ($surveyPages[$currentPage] as $qId): ?>
                <?php
                $qText = array_filter($questions, fn($q) => $q['id'] === $qId)[array_key_first(array_filter($questions, fn($q) => $q['id'] === $qId))]['text'];
                ?>
                <div class="mb-6">
                    <p class="font-semibold"><?php echo htmlspecialchars($qText); ?></p>
                    <div class="flex justify-between mt-2">
                        <?php foreach (["Disagree strongly", "Disagree somewhat", " Agree somewhat", " Agree strongly"] as $option): ?>
                            <label class="inline-flex items-center">
                                <input type="radio" name="<?php echo $qId; ?>" value="<?php echo $option; ?>" <?php echo (isset($_SESSION['responses'][$qId]) && $_SESSION['responses'][$qId] === $option) ? 'checked' : ''; ?> class="form-radio" <?php echo $required[$qId] ? 'required' : ''; ?>>
                                <span class="ml-2"><?php echo $option; ?></span>
                            </label>
                        <?php endforeach; ?>
                    </div>
                </div>
            <?php endforeach; ?>
            <div class="flex justify-between">
                <?php if ($currentPage > 0): ?>
                    <button type="submit" name="back" class="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600">Back</button>
                <?php else: ?>
                    <div></div>
                <?php endif; ?>
                <?php if ($currentPage < count($surveyPages) - 1): ?>
                    <button type="submit" name="next" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">Next</button>
                <?php else: ?>
                    <button type="submit" name="finish" class="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">Finish</button>
                <?php endif; ?>
            </div>
        </form>
    </div>
</body>
</html>