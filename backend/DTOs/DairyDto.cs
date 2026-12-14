using System;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace OnlineDiaryAPI.DTOs
{
    public class NullableIntConverter : JsonConverter<int?>
    {
        public override int? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        {
            if (reader.TokenType == JsonTokenType.Null) return null;
            if (reader.TokenType == JsonTokenType.Number) return reader.GetInt32();
            if (reader.TokenType == JsonTokenType.String)
            {
                var str = reader.GetString();
                if (string.IsNullOrWhiteSpace(str)) return null;
                if (int.TryParse(str, out int val)) return val;
            }
            return null;
        }

        public override void Write(Utf8JsonWriter writer, int? value, JsonSerializerOptions options)
        {
            if (value.HasValue) writer.WriteNumberValue(value.Value);
            else writer.WriteNullValue();
        }
    }

    public class DiaryDto
    {
        public int Id { get; set; }
        public DateTime Date { get; set; } = DateTime.Now;
        public string? Description { get; set; }
        public string? Type { get; set; }
        public string? Class { get; set; }
        public string? Subject { get; set; }
        public string? Teacher { get; set; }
        public string? TeacherNote { get; set; }
        public string? TargetType { get; set; } = "class";

        [JsonConverter(typeof(NullableIntConverter))]
        public int? StudentId { get; set; }

        public string? StudentName { get; set; }
        public string? VoiceNote { get; set; }
    }
}