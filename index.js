function makeDifficulties(jsonfile, jsonfile2) {
    const container = document.getElementById("difficulties");
    const difficulties = jsonfile['notes'];
    container.innerHTML = '';

    for (const key in difficulties) {
        if (difficulties.hasOwnProperty(key)) {
            const button = document.createElement("button");
            button.textContent = key;
            //button.id = `btn-${key}`;

            button.addEventListener("click", () => {
                console.log(`You clicked the ${key} button!`);
                convertJson(jsonfile, jsonfile2, key);
            });

            container.appendChild(button);
        }
    }
}

function readJson(chartText, metadataText) {
    const jsonfile = JSON.parse(chartText);
    const jsonfile2 = JSON.parse(metadataText);

    makeDifficulties(jsonfile, jsonfile2);
}

function convertJson(jsonfile, jsonfile2, songDifficulty) {
    let fileStr = "";

    const timeList = jsonfile2["timeChanges"];
    console.log(timeList[0].bpm);

    let BPM = timeList[0].bpm;
    let ChangeBPM = false;
    let sectionTime = 0;

    let sectionI = 1;
    let Musthit = 0;

    const STEP_MS = ((60 / BPM) * 4) * 1000;

    function append_event(time, e, payload) {
        return `#${time}-${e}-${payload.join("-")}-${ChangeBPM}-${BPM}⚠`;
    }

    // =====================
    // EVENTS
    // =====================
    for (const event of jsonfile["events"]) {
        const t = event["t"];
        const e = event["e"];
        const v = event["v"];

        // FocusCamera
        if (e === "FocusCamera") {
            Musthit = (typeof v === "object" && v !== null && "char" in v)
                ? v["char"]
                : v;

            while (sectionTime < t) {
                fileStr += append_event(sectionTime, e, [Musthit]);
                sectionTime += STEP_MS;
            }

            fileStr += append_event(t, e, [Musthit]);
        }

        // ZoomCamera
        else if (e === "ZoomCamera") {
            const steps = v["duration"];
            const zoom = v["zoom"];

            while (sectionTime < t) {
                fileStr += append_event(sectionTime, e, [steps, zoom]);
                sectionTime += STEP_MS;
            }

            fileStr += append_event(t, e, [steps, zoom]);
        }
    }

    // =====================
    // NOTES
    // =====================
    let notesArray;

    if (Array.isArray(jsonfile["notes"])) {
        notesArray = jsonfile["notes"];
    } else if (jsonfile["notes"] && jsonfile["notes"][songDifficulty]) {
        notesArray = jsonfile["notes"][songDifficulty];
    } else {
        console.error("Could not find notes for difficulty:", songDifficulty);
        console.log(jsonfile['notes']);
        return;
    }

    console.log("Using notesArray:", notesArray);


    let sectionNoteI = 1;

    for (const sectionNote of notesArray) {

        let noteData = "";
        let NoteDataI = 1;

        let Time = sectionNote["t"];
        let ID = sectionNote["d"];
        let NoteLength = 0;

        if (ID !== -1) {

            if (ID > 3) {
                ID -= 4;
            } else {
                ID += 4;
            }

            if ("l" in sectionNote) {
                NoteLength = sectionNote["l"];
            }

            const values = Object.values(sectionNote);

            for (const note of values) {
                if (NoteDataI === 1) {
                    noteData = `?${Time}`;
                }
                else if (NoteDataI === 2) {
                    noteData += `_${ID}`;
                }
                else if (NoteDataI === 3) {
                    noteData += `_${NoteLength}`;
                }

                NoteDataI++;
            }

            if (sectionI === notesArray.length && sectionNoteI === values.length) {
                fileStr += noteData;
            } else {
                fileStr += noteData + "⚠";
            }

            sectionNoteI++;
            sectionI++;
        }
    }

    // =====================
    // SONG DATA
    // =====================
    let songSpeed = jsonfile["scrollSpeed"][songDifficulty];
    if (songSpeed == null) {
        songSpeed = jsonfile["scrollSpeed"]["default"];
    }

    const songName = jsonfile2["songName"];

    fileStr += `&${songDifficulty}⚠`;
    fileStr += `@${BPM}⚠`;
    fileStr += `$${songSpeed}⚠`;
    fileStr += `%${songName}`;

    console.log("FINAL STRING:");
    console.log(fileStr);

    navigator.clipboard.writeText(fileStr)
        .then(() => console.log("############################ COPIED TO CLIPBOARD"))
        .catch(err => console.error("Clipboard error:", err));

    alert('Copied to clipboard')
    
    return fileStr;
}

function convert_button() {
    const chartInput = document.getElementById("jsonInput");
    const metadataInput = document.getElementById("metadataInput");

    const chartFile = chartInput.files[0];
    const metadataFile = metadataInput.files[0];

    // If files are uploaded, read and store them
    if (chartFile && metadataFile) {
        const chartReader = new FileReader();
        const metadataReader = new FileReader();

        chartReader.onload = function(e) {
            const chartContent = e.target.result;
            localStorage.setItem("chartData", chartContent);

            metadataReader.onload = function(e2) {
                const metadataContent = e2.target.result;
                localStorage.setItem("metadataData", metadataContent);

                readJson(chartContent, metadataContent);
            };

            metadataReader.readAsText(metadataFile);
        };

        chartReader.readAsText(chartFile);
    }
    else {
        // If no files selected, try loading saved versions
        const savedChart = localStorage.getItem("chartData");
        const savedMetadata = localStorage.getItem("metadataData");

        if (savedChart && savedMetadata) {
            readJson(savedChart, savedMetadata);
        } else {
            console.log("No files selected and nothing saved.");
        }
    }
}

function fitTextByContent(span) {
    // At text length 14 or under we stay at 23px
    const text = span.textContent;
    const eachPixelWeGoDownForEachLetter = 1;
    let subtract = 0;

    if (text.length > 14) {
        subtract = eachPixelWeGoDownForEachLetter * (text.length - 14);
    }
    span.style.fontSize = 23 - subtract + 'px';
}

document.getElementById("jsonInput").addEventListener("change", function(event) {
    const file = event.target.files[0];
    if (!file) return;

    const span = document.getElementById("chartText");

    span.textContent = file.name.split('.json')[0];
    fitTextByContent(span, span.parentElement);
});

document.getElementById("metadataInput").addEventListener("change", function(event) {
    const file = event.target.files[0];
    if (!file) return;

    const span = document.getElementById("metadataText");
    
    span.textContent = file.name.split('.json')[0];
    fitTextByContent(span, span.parentElement);
});