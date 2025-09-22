using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using StudentApi.Models;

namespace StudentApi.Data;

public class AppDbContext : IdentityDbContext<AppUser, IdentityRole<int>, int>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) {}

    public DbSet<Student> Students => Set<Student>();
    public DbSet<Course> Courses => Set<Course>();
    public DbSet<Term> Terms => Set<Term>();
    public DbSet<Section> Sections => Set<Section>();
    public DbSet<Enrollment> Enrollments => Set<Enrollment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // AppUser ↔ Student (optional 1:1)
        modelBuilder.Entity<AppUser>()
            .HasOne(u => u.Student)
            .WithOne()
            .HasForeignKey<AppUser>(u => u.StudentId)
            .OnDelete(DeleteBehavior.SetNull);

        // your existing relationships…
        modelBuilder.Entity<Section>()
            .HasOne(s => s.Course).WithMany(c => c.Sections)
            .HasForeignKey(s => s.CourseId).OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Section>()
            .HasOne(s => s.Term).WithMany(t => t.Sections)
            .HasForeignKey(s => s.TermId).OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Enrollment>()
            .HasOne(e => e.Student).WithMany(st => st.Enrollments)
            .HasForeignKey(e => e.StudentId).OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Enrollment>()
            .HasOne(e => e.Section).WithMany(sec => sec.Enrollments)
            .HasForeignKey(e => e.SectionId).OnDelete(DeleteBehavior.Cascade);

        // Dates as pure SQL 'date' (no time/timezone)
        modelBuilder.Entity<Student>()
            .Property(s => s.BirthDate)
            .HasColumnType("date");

        modelBuilder.Entity<Term>()
            .Property(t => t.StartDate).HasColumnType("date");
        modelBuilder.Entity<Term>()
            .Property(t => t.EndDate).HasColumnType("date");

    }
}
