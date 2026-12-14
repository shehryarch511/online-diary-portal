using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.Repositories;

var builder = WebApplication.CreateBuilder(args);

// Configure maximum request body size to 50MB for audio voice notes
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 50 * 1024 * 1024;
});

// Add CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend",
        builder =>
        {
            builder.AllowAnyOrigin()
                   .AllowAnyMethod()
                   .AllowAnyHeader();
        });
});

builder.Services.AddControllers();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddSingleton<SqlConnectionFactory>();
builder.Services.AddScoped<StudentRepository>();
builder.Services.AddScoped<ClassRepository>();
builder.Services.AddScoped<TeacherRepository>();
builder.Services.AddScoped<SubjectRepository>();
builder.Services.AddScoped<TeachesRepository>();
builder.Services.AddScoped<DiaryRepository>();
builder.Services.AddScoped<NoteRepository>();
builder.Services.AddScoped<ParentRepository>();
builder.Services.AddScoped<AuthRepository>();
builder.Services.AddScoped<UpdateDiaryRepository>();
builder.Services.AddScoped<PrincipalRepository>();
builder.Services.AddScoped<ComplaintRepository>();

// New Module Repositories
builder.Services.AddScoped<FinanceNoticeRepository>();
builder.Services.AddScoped<TeacherReviewRepository>();
builder.Services.AddScoped<LeaveApplicationRepository>();
builder.Services.AddScoped<NurseryPhotoRepository>();
builder.Services.AddScoped<ExamResultRepository>();
builder.Services.AddScoped<SchoolNoticeRepository>();
builder.Services.AddScoped<PtmAppointmentRepository>();
builder.Services.AddScoped<TutorRepository>();
builder.Services.AddScoped<ParentMessageRepository>();

var app = builder.Build();

app.UseCors("AllowFrontend");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();