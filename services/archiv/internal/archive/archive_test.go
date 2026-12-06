package archive

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/rs/zerolog"
	_ "modernc.org/sqlite"
)

const testDatabaseSQL = `
CREATE TABLE "hörspiel" (
  "hörspielID" INTEGER PRIMARY KEY,
  "titel" TEXT NOT NULL,
  "kurzbeschreibung" TEXT,
  "beschreibung" TEXT,
  "metabeschreibung" TEXT,
  "veröffentlichungsdatum" DATE,
  "artwork" INTEGER NOT NULL,
  "urlCoverDreifragezeichen" TEXT,
  "idAppleMusic" TEXT,
  "idSpotify" TEXT,
  "idBookbeat" TEXT,
  "idAmazonMusic" TEXT,
  "idAmazon" TEXT,
  "idYouTubeMusic" TEXT,
  "idDeezer" TEXT,
  "urlDreifragezeichen" TEXT
);
CREATE TABLE "serie" ("nummer" INTEGER PRIMARY KEY, "hörspielID" INTEGER UNIQUE);
CREATE TABLE "spezial" ("hörspielID" INTEGER PRIMARY KEY, "position" INTEGER UNIQUE);
CREATE TABLE "kurzgeschichten" ("hörspielID" INTEGER PRIMARY KEY);
CREATE TABLE "dieDr3i" ("nummer" INTEGER, "hörspielID" INTEGER PRIMARY KEY);
CREATE TABLE "kids" ("nummer" INTEGER, "hörspielID" INTEGER PRIMARY KEY);
CREATE TABLE "sonstige" ("hörspielID" INTEGER PRIMARY KEY);
CREATE TABLE "hörspielTeil" ("teil" INTEGER PRIMARY KEY, "hörspiel" INTEGER, "position" INTEGER);
CREATE TABLE "track" ("trackID" INTEGER PRIMARY KEY, "dauer" INTEGER NOT NULL);
CREATE TABLE "kapitel" ("trackID" INTEGER PRIMARY KEY, "hörspielID" INTEGER, "position" INTEGER, "abweichenderTitel" TEXT);
CREATE TABLE "person" ("personID" INTEGER PRIMARY KEY, "name" TEXT NOT NULL);
CREATE TABLE "rolle" ("rolleID" INTEGER PRIMARY KEY, "name" TEXT NOT NULL);
CREATE TABLE "sprechrolle" ("sprechrolleID" INTEGER PRIMARY KEY, "hörspielID" INTEGER, "rolleID" INTEGER, "position" INTEGER);
CREATE TABLE "spricht" ("sprechrolleID" INTEGER, "personID" INTEGER, "position" INTEGER);
CREATE TABLE "hörspielBuchautor" ("hörspielID" INTEGER, "personID" INTEGER);
CREATE TABLE "hörspielSkriptautor" ("hörspielID" INTEGER, "personID" INTEGER);
CREATE VIEW "alleIDs" AS
  SELECT 'serie' AS "sammlung", "nummer", "hörspielID" FROM "serie" UNION
  SELECT 'spezial', NULL, "hörspielID" FROM "spezial" UNION
  SELECT 'kurzgeschichten', NULL, "hörspielID" FROM "kurzgeschichten" UNION
  SELECT 'die_dr3i', "nummer", "hörspielID" FROM "dieDr3i" UNION
  SELECT 'kids', "nummer", "hörspielID" FROM "kids" UNION
  SELECT 'sonstige', NULL, "hörspielID" FROM "sonstige";
CREATE VIEW "alle" AS SELECT * FROM "alleIDs" JOIN "hörspiel" USING("hörspielID");
INSERT INTO "hörspiel" VALUES
  (1, 'und der Papagei', 'Kurzbeschreibung', 'Volle Beschreibung', NULL, '2000-01-02', 1, 'https://cdn.example/cover1', '1092529875', 'spotify-id', 'bookbeat-id', 'amazon-music-id', 'amazon-id', 'youtube-id', 'deezer-id', 'https://dreifragezeichen.de/produktwelt/details/und-der-papagei'),
  (2, 'Master of Chess (Live & Unplugged)', NULL, NULL, 'Metabeschreibung', NULL, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  (3, 'Kurzgeschichte', NULL, NULL, NULL, '2001-01-01', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  (4, 'Multipart', NULL, 'Gesamter Teil', NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
  (5, 'Multipart Teil 1', NULL, NULL, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO "serie" VALUES (1, 1);
INSERT INTO "spezial" VALUES (2, 1), (4, 2);
INSERT INTO "kurzgeschichten" VALUES (3);
INSERT INTO "hörspielTeil" VALUES (5, 4, 1);
INSERT INTO "track" VALUES (1, 1000), (2, 2000), (3, 400), (4, 600);
INSERT INTO "kapitel" VALUES (1, 1, 1, NULL), (2, 1, 2, NULL), (3, 5, 1, NULL), (4, 5, 2, NULL);
INSERT INTO "person" VALUES (1, 'Robert Arthur'), (2, 'William Arden'), (3, 'H. G. Francis'), (4, 'Oliver Rohrbeck'), (5, 'Peter Pasetti'), (6, 'Another Actor'), (7, 'Kurzgeschichte Author'), (8, 'Kurzgeschichte Speaker');
INSERT INTO "rolle" VALUES (1, 'Justus Jonas'), (2, 'Hitchcock, Erzähler'), (3, 'Kurzgeschichte Role');
INSERT INTO "hörspielBuchautor" VALUES (1, 1), (1, 2), (3, 7);
INSERT INTO "hörspielSkriptautor" VALUES (1, 3);
INSERT INTO "sprechrolle" VALUES (1, 1, 1, 2), (2, 1, 2, 1), (3, 3, 3, 1);
INSERT INTO "spricht" VALUES (1, 4, 1), (1, 6, 2), (2, 5, 1), (3, 8, 1);
ALTER TABLE "hörspiel" ADD COLUMN "cover" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "hörspiel" ADD COLUMN "urlCoverApple" TEXT;
ALTER TABLE "hörspiel" ADD COLUMN "urlCoverKosmos" TEXT;
UPDATE "hörspiel" SET "cover" = 1 WHERE "hörspielID" = 2;
UPDATE "hörspiel" SET "urlCoverApple" = 'https://cdn.example/itunes1', "urlCoverKosmos" = 'https://cdn.example/kosmos1' WHERE "hörspielID" = 1;
UPDATE "hörspiel" SET "urlCoverApple" = 'https://cdn.example/itunes2', "urlCoverKosmos" = 'https://cdn.example/kosmos2' WHERE "hörspielID" = 2;
UPDATE "hörspiel" SET "urlCoverApple" = '', "urlCoverKosmos" = 'https://cdn.example/kosmos4' WHERE "hörspielID" = 4;
`

func TestLoadFolgenMapsSelectedFields(t *testing.T) {
	db := openTestDB(t)
	if _, err := db.Exec(testDatabaseSQL); err != nil {
		t.Fatalf("create test database: %v", err)
	}

	folgen, err := loadFolgen(db)
	if err != nil {
		t.Fatalf("load Folgen: %v", err)
	}
	if len(folgen) != 4 {
		t.Fatalf("got %d Folgen, want 4 serie/specials/Kurzgeschichten entries", len(folgen))
	}

	mainFolge := folgen[0]
	if mainFolge.ID != 1 || mainFolge.Collection != "serie" || mainFolge.Number == nil || *mainFolge.Number != 1 {
		t.Fatalf("unexpected ID or number: %+v", mainFolge)
	}
	if mainFolge.Title != "und der Papagei" || mainFolge.Description == nil || *mainFolge.Description != "Kurzbeschreibung\nVolle Beschreibung" {
		t.Fatalf("unexpected title or full description: %+v", mainFolge)
	}
	if mainFolge.ReleaseDate == nil || *mainFolge.ReleaseDate != "2000-01-02" {
		t.Fatalf("unexpected release date: %+v", mainFolge)
	}
	if mainFolge.TotalDuration == nil || *mainFolge.TotalDuration != 3000 {
		t.Fatalf("unexpected total duration: %+v", mainFolge.TotalDuration)
	}
	if len(mainFolge.Streaming) != 6 || mainFolge.Streaming["appleMusic"] != (Streaming{ID: "1092529875", Link: "https://music.apple.com/de/album/1092529875"}) || mainFolge.Streaming["spotify"] != (Streaming{ID: "spotify-id", Link: "https://open.spotify.com/intl-de/album/spotify-id"}) || mainFolge.Streaming["amazonMusic"] != (Streaming{ID: "amazon-music-id", Link: "https://music.amazon.de/albums/amazon-music-id"}) || mainFolge.Streaming["youtubeMusic"] != (Streaming{ID: "youtube-id", Link: "https://music.youtube.com/browse/youtube-id"}) {
		t.Fatalf("unexpected streaming services: %+v", mainFolge.Streaming)
	}
	if _, ok := mainFolge.Streaming["amazon"]; ok {
		t.Fatalf("purchase-only Amazon link should not be included: %+v", mainFolge.Streaming)
	}
	if mainFolge.Cover == nil || *mainFolge.Cover != "https://cdn.example/cover1" {
		t.Fatalf("unexpected cover URL: %+v", mainFolge.Cover)
	}
	if mainFolge.Weblink == nil || *mainFolge.Weblink != "https://dreifragezeichen.de/produktwelt/details/und-der-papagei" {
		t.Fatalf("unexpected official product link: %+v", mainFolge.Weblink)
	}
	if mainFolge.Artwork == nil || *mainFolge.Artwork != "https://dreimetadaten.de/data/Serie/001/artwork.webp" {
		t.Fatalf("unexpected artwork URL: %+v", mainFolge.Artwork)
	}
	if len(mainFolge.Authors) != 2 || mainFolge.Authors[0] != "Robert Arthur" || mainFolge.Authors[1] != "William Arden" {
		t.Fatalf("unexpected authors: %+v", mainFolge.Authors)
	}
	if len(mainFolge.ScriptAuthors) != 1 || mainFolge.ScriptAuthors[0] != "H. G. Francis" {
		t.Fatalf("unexpected script authors: %+v", mainFolge.ScriptAuthors)
	}
	if len(mainFolge.VoiceRoles) != 3 || mainFolge.VoiceRoles[0] != (VoiceRole{Role: "Hitchcock, Erzähler", Speaker: "Peter Pasetti"}) || mainFolge.VoiceRoles[1] != (VoiceRole{Role: "Justus Jonas", Speaker: "Oliver Rohrbeck"}) || mainFolge.VoiceRoles[2] != (VoiceRole{Role: "Justus Jonas", Speaker: "Another Actor"}) {
		t.Fatalf("unexpected flat voice role entries: %+v", mainFolge.VoiceRoles)
	}

	specialFolge := folgen[1]
	if specialFolge.Collection != "specials" || specialFolge.Number != nil || specialFolge.Description == nil || *specialFolge.Description != "Metabeschreibung" {
		t.Fatalf("unexpected special fields: %+v", specialFolge)
	}
	if specialFolge.TotalDuration != nil {
		t.Fatalf("expected missing duration to be null: %+v", specialFolge)
	}
	if specialFolge.Authors == nil || specialFolge.ScriptAuthors == nil || specialFolge.VoiceRoles == nil {
		t.Fatalf("expected empty credit fields to be arrays: %+v", specialFolge)
	}
	if specialFolge.Cover == nil || *specialFolge.Cover != "https://dreimetadaten.de/data/Spezial/Master-of-Chess-Live--Unplugged/cover.png" {
		t.Fatalf("expected generated cover asset before Apple fallback: %+v", specialFolge.Cover)
	}
	if specialFolge.Artwork == nil || *specialFolge.Artwork != "https://dreimetadaten.de/data/Spezial/Master-of-Chess-Live--Unplugged/artwork.webp" {
		t.Fatalf("unexpected special artwork URL: %+v", specialFolge.Artwork)
	}
	if folgen[2].ID != 4 || folgen[2].Number != nil || folgen[2].TotalDuration == nil || *folgen[2].TotalDuration != 1000 {
		t.Fatalf("expected multipart special duration to sum child chapters: %+v", folgen[2])
	}
	if folgen[2].Cover == nil || *folgen[2].Cover != "https://cdn.example/kosmos4" {
		t.Fatalf("expected Kosmos cover fallback after an empty Apple URL: %+v", folgen[2].Cover)
	}
	kurzgeschichte := folgen[3]
	if kurzgeschichte.ID != 3 || kurzgeschichte.Collection != CollectionKurzgeschichten || kurzgeschichte.Number != nil {
		t.Fatalf("unexpected Kurzgeschichte fields: %+v", kurzgeschichte)
	}
	if kurzgeschichte.Authors == nil || kurzgeschichte.ScriptAuthors == nil || kurzgeschichte.VoiceRoles == nil {
		t.Fatalf("expected standard credit fields on Kurzgeschichte: %+v", kurzgeschichte)
	}
}

func TestSelectCoverURLFallbackOrder(t *testing.T) {
	validURL := func(value string) sql.NullString {
		return sql.NullString{String: value, Valid: true}
	}
	tests := []struct {
		name             string
		coverIndicator   int
		dreifragezeichen sql.NullString
		apple            sql.NullString
		kosmos           sql.NullString
		want             *string
	}{
		{
			name:             "official URL first",
			coverIndicator:   1,
			dreifragezeichen: validURL("https://example.com/official.jpg"),
			apple:            validURL("https://example.com/apple.jpg"),
			kosmos:           validURL("https://example.com/kosmos.jpg"),
			want:             stringPointer("https://example.com/official.jpg"),
		},
		{
			name:           "generated cover before Apple",
			coverIndicator: 1,
			apple:          validURL("https://example.com/apple.jpg"),
			kosmos:         validURL("https://example.com/kosmos.jpg"),
			want:           stringPointer("https://dreimetadaten.de/data/Spezial/Test-Titel/cover.png"),
		},
		{
			name:   "Apple before Kosmos",
			apple:  validURL("https://example.com/apple.jpg"),
			kosmos: validURL("https://example.com/kosmos.jpg"),
			want:   stringPointer("https://example.com/apple.jpg"),
		},
		{
			name:   "Kosmos last fallback",
			kosmos: validURL("https://example.com/kosmos.jpg"),
			want:   stringPointer("https://example.com/kosmos.jpg"),
		},
		{
			name: "missing URLs return nil",
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			got := selectCoverURL(
				"specials",
				sql.NullInt64{},
				"Test Titel",
				test.coverIndicator,
				test.dreifragezeichen,
				test.apple,
				test.kosmos,
			)
			if !reflect.DeepEqual(got, test.want) {
				t.Fatalf("selectCoverURL() = %v, want %v", got, test.want)
			}
		})
	}
}

func stringPointer(value string) *string {
	return &value
}

func TestHTTPHandlerServesNewContractAndDetail(t *testing.T) {
	db := openTestDB(t)
	if _, err := db.Exec(testDatabaseSQL); err != nil {
		t.Fatalf("create test database: %v", err)
	}
	folgen, err := loadFolgen(db)
	if err != nil {
		t.Fatalf("load Folgen: %v", err)
	}
	handler := newHTTPHandler(folgen, zerolog.New(io.Discard))

	listResponse := httptest.NewRecorder()
	handler.ServeHTTP(listResponse, httptest.NewRequest(http.MethodGet, "/folgen?limit=1", nil))
	if listResponse.Code != http.StatusOK {
		t.Fatalf("list status = %d, want %d", listResponse.Code, http.StatusOK)
	}
	var items []Folge
	if err := json.Unmarshal(listResponse.Body.Bytes(), &items); err != nil {
		t.Fatalf("decode list response as a JSON array: %v", err)
	}
	if len(items) != 4 {
		t.Fatalf("got %d items, want 4 serie/specials/Kurzgeschichten entries", len(items))
	}
	responseBody := listResponse.Body.String()
	for _, field := range []string{
		`"id":1`,
		`"collection":"serie"`,
		`"collection":"specials"`,
		`"number":1`,
		`"releaseDate":`,
		`"totalDuration":`,
		`"streaming":`,
		`"appleMusic":{"link":`,
		`"amazonMusic":{"link":`,
		`"youtubeMusic":{"link":`,
		`"weblink":`,
		`"authors":[`,
		`"scriptAuthors":[`,
		`"voiceRoles":[`,
		`"speaker":"`,
	} {
		if !strings.Contains(responseBody, field) {
			t.Errorf("response missing %s: %s", field, responseBody)
		}
	}
	for _, field := range []string{
		`"links":`,
		`"amazon":{"`,
		`www.amazon.de/gp/product`,
		`"speakers"`,
		`"nummer"`,
		`"titel"`,
		`"_id"`,
		`"type"`,
		`"service":`,
	} {
		if strings.Contains(responseBody, field) {
			t.Errorf("response unexpectedly contains %s: %s", field, responseBody)
		}
	}

	shortStoryResponse := httptest.NewRecorder()
	handler.ServeHTTP(shortStoryResponse, httptest.NewRequest(http.MethodGet, "/folgen/3", nil))
	if shortStoryResponse.Code != http.StatusOK {
		t.Fatalf("Kurzgeschichte detail status = %d, want %d", shortStoryResponse.Code, http.StatusOK)
	}
	var listedShortStory Folge
	for _, item := range items {
		if item.ID == 3 {
			listedShortStory = item
		}
	}
	var detailedShortStory Folge
	if err := json.Unmarshal(shortStoryResponse.Body.Bytes(), &detailedShortStory); err != nil {
		t.Fatalf("decode Kurzgeschichte detail response: %v", err)
	}
	if !reflect.DeepEqual(detailedShortStory, listedShortStory) {
		t.Fatalf("Kurzgeschichte detail = %+v, list item = %+v", detailedShortStory, listedShortStory)
	}

	searchOptionsResponse := httptest.NewRecorder()
	handler.ServeHTTP(searchOptionsResponse, httptest.NewRequest(http.MethodGet, "/search-options", nil))
	if searchOptionsResponse.Code != http.StatusOK {
		t.Fatalf("search options status = %d, want %d", searchOptionsResponse.Code, http.StatusOK)
	}
	for _, value := range []string{"kurzgeschichten", "Kurzgeschichte Author", "Kurzgeschichte Role", "Kurzgeschichte Speaker"} {
		if !strings.Contains(searchOptionsResponse.Body.String(), value) {
			t.Errorf("search options missing %q: %s", value, searchOptionsResponse.Body.String())
		}
	}

	detailResponse := httptest.NewRecorder()
	handler.ServeHTTP(detailResponse, httptest.NewRequest(http.MethodGet, "/folgen/2", nil))
	if detailResponse.Code != http.StatusOK {
		t.Fatalf("detail status = %d, want %d", detailResponse.Code, http.StatusOK)
	}
	var detail Folge
	if err := json.Unmarshal(detailResponse.Body.Bytes(), &detail); err != nil {
		t.Fatalf("decode detail response: %v", err)
	}
	if detail.ID != 2 || detail.Number != nil {
		t.Fatalf("unexpected detail response: %+v", detail)
	}
}

func TestHTTPResponsesUseCamelCaseFields(t *testing.T) {
	db := openTestDB(t)
	if _, err := db.Exec(testDatabaseSQL); err != nil {
		t.Fatalf("create test database: %v", err)
	}
	folgen, err := loadFolgen(db)
	if err != nil {
		t.Fatalf("load Folgen: %v", err)
	}
	handler := newHTTPHandler(folgen, zerolog.New(io.Discard))

	for _, endpoint := range []string{"/", "/healthz", "/folgen", "/folgen/1", "/search-options"} {
		t.Run(endpoint, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, endpoint, nil))
			if response.Code != http.StatusOK {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
			}
			var payload any
			if err := json.Unmarshal(response.Body.Bytes(), &payload); err != nil {
				t.Fatalf("decode response: %v", err)
			}
			var checkFields func(any)
			checkFields = func(value any) {
				switch value := value.(type) {
				case map[string]any:
					for key, nested := range value {
						if strings.Contains(key, "_") {
							t.Errorf("response contains snake_case field %q", key)
						}
						checkFields(nested)
					}
				case []any:
					for _, nested := range value {
						checkFields(nested)
					}
				}
			}
			checkFields(payload)
		})
	}
}

func TestHTTPHandlerReturnsEmptySearchOptionArrays(t *testing.T) {
	handler := newHTTPHandler(nil, zerolog.New(io.Discard))
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/search-options", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("search options status = %d, want %d", response.Code, http.StatusOK)
	}
	var options SearchOptions
	if err := json.Unmarshal(response.Body.Bytes(), &options); err != nil {
		t.Fatalf("decode search options response: %v", err)
	}
	want := SearchOptions{
		Speakers:      []string{},
		Roles:         []string{},
		Authors:       []string{},
		ScriptAuthors: []string{},
		Collections:   []Collection{},
	}
	if !reflect.DeepEqual(options, want) {
		t.Fatalf("search options = %+v, want empty arrays %+v", options, want)
	}
}

func TestHTTPHandlerReturnsDistinctSearchOptionsForAvailableFolgen(t *testing.T) {
	now := time.Date(2025, time.February, 2, 0, 0, 0, 0, time.UTC)
	tomorrow := "2025-02-03"
	folgen := []Folge{
		{
			ID:            1,
			Collection:    CollectionSpecials,
			Authors:       []string{"Zed", "Ann", "Ann", " "},
			ScriptAuthors: []string{"Writer"},
			VoiceRoles: []VoiceRole{
				{Role: "Zed role", Speaker: "Zed speaker"},
				{Role: " ", Speaker: " "},
			},
		},
		{
			ID:            2,
			Collection:    CollectionSerie,
			Authors:       []string{"Ann"},
			ScriptAuthors: []string{"Writer", "Alpha"},
			VoiceRoles:    []VoiceRole{{Role: "A role", Speaker: "A speaker"}},
		},
		{
			ID:            3,
			Collection:    CollectionSerie,
			ReleaseDate:   &tomorrow,
			Authors:       []string{"Hidden author"},
			ScriptAuthors: []string{"Hidden script author"},
			VoiceRoles:    []VoiceRole{{Role: "Hidden role", Speaker: "Hidden speaker"}},
		},
		{
			ID:         4,
			Collection: CollectionKurzgeschichten,
			Authors:    []string{"Kurzgeschichte author"},
			VoiceRoles: []VoiceRole{{Role: "Kurzgeschichte role", Speaker: "Kurzgeschichte speaker"}},
		},
	}
	handler := newHTTPHandlerWithClock(folgen, zerolog.New(io.Discard), func() time.Time {
		return now
	})
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/search-options", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("search options status = %d, want %d", response.Code, http.StatusOK)
	}
	var options SearchOptions
	if err := json.Unmarshal(response.Body.Bytes(), &options); err != nil {
		t.Fatalf("decode search options response: %v", err)
	}
	want := SearchOptions{
		Authors:       []string{"Ann", "Kurzgeschichte author", "Zed"},
		ScriptAuthors: []string{"Alpha", "Writer"},
		Collections:   []Collection{CollectionKurzgeschichten, CollectionSerie, CollectionSpecials},
		Speakers:      []string{"A speaker", "Kurzgeschichte speaker", "Zed speaker"},
		Roles:         []string{"A role", "Kurzgeschichte role", "Zed role"},
	}
	if !reflect.DeepEqual(options, want) {
		t.Fatalf("search options = %+v, want %+v", options, want)
	}
}

func TestHTTPHandlerFiltersSearchOptionsByMinimumEpisodeOccurrences(t *testing.T) {
	now := time.Date(2025, time.February, 2, 0, 0, 0, 0, time.UTC)
	tomorrow := "2025-02-03"
	folgen := []Folge{
		{
			ID:         1,
			Collection: CollectionSerie,
			Authors:    []string{"Author"},
			VoiceRoles: []VoiceRole{
				{Role: "Recurring role", Speaker: "Recurring speaker"},
				{Role: "Recurring role", Speaker: "Recurring speaker"},
				{Role: "One-off role", Speaker: "One-off speaker"},
			},
		},
		{
			ID:         1,
			Collection: CollectionSerie,
			VoiceRoles: []VoiceRole{
				{Role: "One-off role", Speaker: "One-off speaker"},
			},
		},
		{
			ID:         2,
			Collection: CollectionSerie,
			VoiceRoles: []VoiceRole{
				{Role: "Recurring role", Speaker: "Recurring speaker"},
			},
		},
		{
			ID:          3,
			Collection:  CollectionSerie,
			ReleaseDate: &tomorrow,
			VoiceRoles: []VoiceRole{
				{Role: "Hidden role", Speaker: "Hidden speaker"},
			},
		},
	}
	handler := newHTTPHandlerWithClock(folgen, zerolog.New(io.Discard), func() time.Time {
		return now
	})
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/search-options?min_occurrences=2", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("search options status = %d, want %d", response.Code, http.StatusOK)
	}
	var options SearchOptions
	if err := json.Unmarshal(response.Body.Bytes(), &options); err != nil {
		t.Fatalf("decode search options response: %v", err)
	}
	want := SearchOptions{
		Speakers:      []string{"Recurring speaker"},
		Roles:         []string{"Recurring role"},
		Authors:       []string{"Author"},
		ScriptAuthors: []string{},
		Collections:   []Collection{CollectionSerie},
	}
	if !reflect.DeepEqual(options, want) {
		t.Fatalf("search options = %+v, want %+v", options, want)
	}
}

func TestHTTPHandlerSortsSpeakersAndRoles(t *testing.T) {
	folgen := []Folge{
		{
			ID:         1,
			Collection: CollectionSerie,
			VoiceRoles: []VoiceRole{
				{Role: "Common role", Speaker: "Common speaker"},
				{Role: "Alpha role", Speaker: "Alpha speaker"},
				{Role: "Rare role", Speaker: "Rare speaker"},
			},
		},
		{
			ID:         2,
			Collection: CollectionSerie,
			VoiceRoles: []VoiceRole{
				{Role: "Common role", Speaker: "Common speaker"},
				{Role: "Zeta role", Speaker: "Zeta speaker"},
			},
		},
		{
			ID:         3,
			Collection: CollectionSerie,
			VoiceRoles: []VoiceRole{
				{Role: "Common role", Speaker: "Common speaker"},
				{Role: "Alpha role", Speaker: "Alpha speaker"},
				{Role: "Zeta role", Speaker: "Zeta speaker"},
			},
		},
	}
	handler := newHTTPHandler(folgen, zerolog.New(io.Discard))
	for _, test := range []struct {
		name string
		path string
		want SearchOptions
	}{
		{
			name: "occurrence sort is the default",
			path: "/search-options",
			want: SearchOptions{
				Speakers:      []string{"Common speaker", "Alpha speaker", "Zeta speaker", "Rare speaker"},
				Roles:         []string{"Common role", "Alpha role", "Zeta role", "Rare role"},
				Authors:       []string{},
				ScriptAuthors: []string{},
				Collections:   []Collection{CollectionSerie},
			},
		},
		{
			name: "name sort",
			path: "/search-options?sort=name",
			want: SearchOptions{
				Speakers:      []string{"Alpha speaker", "Common speaker", "Rare speaker", "Zeta speaker"},
				Roles:         []string{"Alpha role", "Common role", "Rare role", "Zeta role"},
				Authors:       []string{},
				ScriptAuthors: []string{},
				Collections:   []Collection{CollectionSerie},
			},
		},
	} {
		t.Run(test.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, test.path, nil))
			if response.Code != http.StatusOK {
				t.Fatalf("search options status = %d, want %d", response.Code, http.StatusOK)
			}
			var options SearchOptions
			if err := json.Unmarshal(response.Body.Bytes(), &options); err != nil {
				t.Fatalf("decode search options response: %v", err)
			}
			if !reflect.DeepEqual(options, test.want) {
				t.Fatalf("search options = %+v, want %+v", options, test.want)
			}
		})
	}
}

func TestHTTPHandlerRejectsInvalidSearchOptionOccurrenceThreshold(t *testing.T) {
	handler := newHTTPHandler(nil, zerolog.New(io.Discard))
	for _, threshold := range []string{"0", "-1", "invalid", ""} {
		t.Run(threshold, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(
				http.MethodGet,
				"/search-options?min_occurrences="+threshold,
				nil,
			))
			if response.Code != http.StatusBadRequest {
				t.Fatalf("search options status = %d, want %d", response.Code, http.StatusBadRequest)
			}
		})
	}
}

func TestHTTPHandlerRejectsInvalidSearchOptionSort(t *testing.T) {
	handler := newHTTPHandler(nil, zerolog.New(io.Discard))
	for _, sortBy := range []string{"", "count", "alphabetical"} {
		t.Run(sortBy, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(
				http.MethodGet,
				"/search-options?sort="+sortBy,
				nil,
			))
			if response.Code != http.StatusBadRequest {
				t.Fatalf("search options status = %d, want %d", response.Code, http.StatusBadRequest)
			}
		})
	}
}

func TestHTTPHandlerListsFolgenByReleaseDateDescending(t *testing.T) {
	olderDate := "2020-01-01"
	newerDate := "2024-06-15"
	equalDate := "2024-06-15"
	folgen := []Folge{
		{ID: 1, ReleaseDate: &olderDate},
		{ID: 2},
		{ID: 3, ReleaseDate: &newerDate},
		{ID: 4, ReleaseDate: &equalDate},
	}
	handler := newHTTPHandler(folgen, zerolog.New(io.Discard))
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/folgen", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("list status = %d, want %d", response.Code, http.StatusOK)
	}
	var items []Folge
	if err := json.Unmarshal(response.Body.Bytes(), &items); err != nil {
		t.Fatalf("decode list response: %v", err)
	}
	wantIDs := []int64{3, 4, 1, 2}
	if len(items) != len(wantIDs) {
		t.Fatalf("got %d items, want %d", len(items), len(wantIDs))
	}
	for index, item := range items {
		if item.ID != wantIDs[index] {
			t.Errorf("item %d ID = %d, want %d", index, item.ID, wantIDs[index])
		}
	}
}

func TestHTTPHandlerHidesFolgenUntilOneDayAfterReleaseDate(t *testing.T) {
	now := time.Date(2025, time.February, 2, 0, 0, 0, 0, time.UTC)
	yesterday := "2025-02-01"
	today := "2025-02-02"
	tomorrow := "2025-02-03"
	folgen := []Folge{
		{ID: 1, ReleaseDate: &yesterday},
		{ID: 2, ReleaseDate: &today},
		{ID: 3, ReleaseDate: &tomorrow},
		{ID: 4, ReleaseDate: nil},
		{ID: 5, Collection: CollectionKurzgeschichten, ReleaseDate: &today, Authors: []string{"Hidden Kurzgeschichte author"}, VoiceRoles: []VoiceRole{{Role: "Hidden Kurzgeschichte role", Speaker: "Hidden Kurzgeschichte speaker"}}},
	}
	handler := newHTTPHandlerWithClock(folgen, zerolog.New(io.Discard), func() time.Time {
		return now
	})

	listResponse := httptest.NewRecorder()
	handler.ServeHTTP(listResponse, httptest.NewRequest(http.MethodGet, "/folgen", nil))
	var items []Folge
	if err := json.Unmarshal(listResponse.Body.Bytes(), &items); err != nil {
		t.Fatalf("decode list response: %v", err)
	}
	if len(items) != 2 || items[0].ID != 1 || items[1].ID != 4 {
		t.Fatalf("visible Folgen = %+v, want IDs [1 4]", items)
	}

	for _, test := range []struct {
		id         string
		wantStatus int
	}{
		{id: "1", wantStatus: http.StatusOK},
		{id: "2", wantStatus: http.StatusNotFound},
		{id: "3", wantStatus: http.StatusNotFound},
		{id: "5", wantStatus: http.StatusNotFound},
	} {
		response := httptest.NewRecorder()
		handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/folgen/"+test.id, nil))
		if response.Code != test.wantStatus {
			t.Errorf("detail status for Folge %s = %d, want %d", test.id, response.Code, test.wantStatus)
		}
	}

	optionsResponse := httptest.NewRecorder()
	handler.ServeHTTP(optionsResponse, httptest.NewRequest(http.MethodGet, "/search-options", nil))
	if strings.Contains(optionsResponse.Body.String(), "Hidden Kurzgeschichte") {
		t.Fatalf("released-today Kurzgeschichte leaked into search options: %s", optionsResponse.Body.String())
	}
}

func TestHTTPHandlerLogsRequestMetadata(t *testing.T) {
	var output bytes.Buffer
	handler := newHTTPHandler(nil, zerolog.New(&output))
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/healthz?token=secret", nil)
	handler.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("health status = %d, want %d", response.Code, http.StatusOK)
	}
	var logEntry map[string]any
	if err := json.Unmarshal(output.Bytes(), &logEntry); err != nil {
		t.Fatalf("decode request log: %v", err)
	}
	if logEntry["method"] != http.MethodGet || logEntry["path"] != "/healthz" || logEntry["status"] != float64(http.StatusOK) {
		t.Fatalf("unexpected request log fields: %+v", logEntry)
	}
	bytesWritten, ok := logEntry["bytes"].(float64)
	if !ok || bytesWritten <= 0 {
		t.Fatalf("expected response byte count in request log: %+v", logEntry)
	}
	if strings.Contains(output.String(), "secret") {
		t.Fatalf("request log should not include query parameters: %s", output.String())
	}
}

func TestHTTPHandlerDoesNotAllowCrossOriginRequests(t *testing.T) {
	handler := newHTTPHandler(nil, zerolog.New(io.Discard))
	for _, origin := range []string{"http://localhost:8081", "https://example.com"} {
		for _, method := range []string{http.MethodGet, http.MethodOptions} {
			t.Run(origin+"/"+method, func(t *testing.T) {
				request := httptest.NewRequest(method, "/healthz", nil)
				request.Header.Set("Origin", origin)
				if method == http.MethodOptions {
					request.Header.Set("Access-Control-Request-Method", http.MethodGet)
				}
				response := httptest.NewRecorder()
				handler.ServeHTTP(response, request)

				if allowed := response.Header().Get("Access-Control-Allow-Origin"); allowed != "" {
					t.Errorf("unexpected allowed origin: %q", allowed)
				}
				if method == http.MethodOptions && response.Code != http.StatusMethodNotAllowed {
					t.Errorf("preflight status = %d, want %d", response.Code, http.StatusMethodNotAllowed)
				}
			})
		}
	}
}

func openTestDB(t *testing.T) *sql.DB {
	t.Helper()
	db, err := sql.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatalf("open in-memory SQLite database: %v", err)
	}
	db.SetMaxOpenConns(1)
	t.Cleanup(func() {
		_ = db.Close()
	})
	return db
}
