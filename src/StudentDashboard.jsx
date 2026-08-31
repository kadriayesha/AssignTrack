import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import "./dashboard.css";

/* =========================================================
   DEMO ASSIGNMENTS
   Later these can come from your backend/database.
========================================================= */

const DEFAULT_ASSIGNMENTS = [
  {
    id: 1,
    name: "DBMS Report",
    subject: "Database Management",
    description:
      "Prepare a report covering normalization, ER diagrams and relational database concepts.",
    deadline: "2026-09-02T23:59",
    status: "Pending",
    icon: "▣",
    attachment: "DBMS_Question.pdf",
  },
  {
    id: 2,
    name: "CN Assignment",
    subject: "Computer Networks",
    description:
      "Complete the given questions on computer networks and submit the final document.",
    deadline: "2026-09-04T23:59",
    status: "Pending",
    icon: "⌘",
    attachment: "CN_Assignment.pdf",
  },
  {
    id: 3,
    name: "Web Dev Task",
    subject: "Web Development",
    description:
      "Create the requested responsive webpage using HTML and CSS.",
    deadline: "2026-09-10T23:59",
    status: "Pending",
    icon: "▤",
    attachment: "Web_Development_Task.pdf",
  },
  {
    id: 4,
    name: "Python Practical",
    subject: "Python Programming",
    description:
      "Complete the practical exercises and submit the Python source files.",
    deadline: "2026-08-28T23:59",
    status: "Submitted",
    icon: "⌘",
    attachment: "Python_Practical.pdf",
  },
];

/* =========================================================
   HELPERS
========================================================= */

function formatDeadline(dateString) {
  const date = new Date(dateString);

  return {
    date: date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time: date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/);

  if (!parts[0]) {
    return "ST";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getAssignmentDateKey(deadline) {
  return getDateKey(new Date(deadline));
}

/* =========================================================
   SIDEBAR
   IMPORTANT:
   This component is outside StudentDashboard.
   This fixes the React static-components ESLint error.
========================================================= */

function Sidebar({
  activePage,
  navigate,
  navItems,
  theme,
  changeTheme,
  onLogout,
  mobileMenuOpen,
  sidebarRef,
}) {
  return (
    <aside
      ref={sidebarRef}
      className={`sidebar ${
        mobileMenuOpen ? "mobile-open" : ""
      }`}
    >
      <div className="brand">
        <div className="brand-icon">◆</div>

        <div>
          <div className="brand-name">
            Assign<span>Track</span>
          </div>

          <div className="brand-tagline">
            Track. Submit. Succeed.
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const active = activePage === item.name;

          return (
            <button
              key={item.name}
              type="button"
              className={`nav-item ${
                active ? "active" : ""
              }`}
              onClick={() => navigate(item.name)}
            >
              <span className="nav-icon">
                {item.icon}
              </span>

              <span className="nav-label">
                {item.label || item.name}
              </span>

              {typeof item.count === "number" && (
                <b
                  className={`nav-count ${
                    item.danger ? "danger" : ""
                  }`}
                >
                  {item.count}
                </b>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="motivation-card">
          <div className="motivation-text">
            Consistency today.
            <br />
            Success tomorrow.
          </div>

          <div className="rocket">🚀</div>
        </div>

        <button
          type="button"
          className="theme-toggle"
          onClick={changeTheme}
        >
          <span>
            {theme === "dark" ? "☾" : "☀"}
          </span>

          <div>
            <small>Appearance</small>

            <strong>
              {theme === "dark"
                ? "Dark Mode"
                : "Light Mode"}
            </strong>
          </div>

          <div className="toggle-switch">
            <div
              className={`toggle-circle ${
                theme === "light" ? "on" : ""
              }`}
            />
          </div>
        </button>

        <button
          type="button"
          className="logout-btn"
          onClick={onLogout}
        >
          <span>↪</span>
          Logout
        </button>
      </div>
    </aside>
  );
}

/* =========================================================
   TOPBAR
========================================================= */

function Topbar({
  searchTerm,
  setSearchTerm,
  globalSearchResults,
  setSelectedAssignment,
  setMobileMenuOpen,
  studentName,
  studentUsername,
}) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="menu-btn"
        onClick={() =>
          setMobileMenuOpen((value) => !value)
        }
      >
        ☰
      </button>

      <div className="top-search-wrapper">
        <div className="search-box">
          <span>⌕</span>

          <input
            type="text"
            value={searchTerm}
            onChange={(event) =>
              setSearchTerm(event.target.value)
            }
            placeholder="Search assignments..."
            autoComplete="off"
          />

          <kbd>Ctrl K</kbd>
        </div>

        {searchTerm.trim() && (
          <div className="global-search-results">
            {globalSearchResults.length > 0 ? (
              globalSearchResults.map(
                (assignment) => (
                  <button
                    type="button"
                    key={assignment.id}
                    onClick={() => {
                      setSelectedAssignment(
                        assignment
                      );
                      setSearchTerm("");
                    }}
                  >
                    <strong>
                      {assignment.name}
                    </strong>

                    <small>
                      {assignment.subject}
                    </small>
                  </button>
                )
              )
            ) : (
              <div className="no-results">
                No assignments found.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="top-actions">
        <button
          type="button"
          className="notification"
        >
          ♧
          <span>3</span>
        </button>

        <div className="profile">
          <div className="profile-avatar">
            {getInitials(studentName)}
          </div>

          <div className="profile-info">
            <strong>{studentName}</strong>

            <small>{studentUsername}</small>
          </div>

          <span className="profile-arrow">
            ⌄
          </span>
        </div>
      </div>
    </header>
  );
}

/* =========================================================
   PAGE HEADER
========================================================= */

function PageHeader({ title, description }) {
  return (
    <div className="page-header">
      <h1>{title}</h1>

      <p>{description}</p>
    </div>
  );
}

/* =========================================================
   STUDENT DASHBOARD
========================================================= */

export default function StudentDashboard({
  user,
  onLogout,
}) {
  const [activePage, setActivePage] =
    useState("Dashboard");

  const [theme, setTheme] = useState(() => {
    return (
      localStorage.getItem(
        "assigntrackTheme"
      ) || "dark"
    );
  });

  const [searchTerm, setSearchTerm] =
    useState("");

  const [assignmentSearch, setAssignmentSearch] =
    useState("");

  const [assignmentFilter, setAssignmentFilter] =
    useState("All");

  const [selectedAssignment, setSelectedAssignment] =
    useState(null);

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false);

  /* =========================================================
     CALENDAR STATE
  ========================================================= */

  const today = new Date();

  const [calendarDate, setCalendarDate] =
    useState(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      )
    );

  const [selectedDate, setSelectedDate] =
    useState(null);

  const sidebarRef = useRef(null);

  /* =========================================================
     USER
  ========================================================= */

  const studentName =
    user?.name ||
    user?.fullName ||
    user?.username ||
    "Student";

  const studentUsername =
    user?.username || "Student";

  /* =========================================================
     THEME
  ========================================================= */

  useEffect(() => {
    localStorage.setItem(
      "assigntrackTheme",
      theme
    );
  }, [theme]);

  const changeTheme = () => {
    const windowScroll = window.scrollY;

    const sidebarScroll =
      sidebarRef.current
        ? sidebarRef.current.scrollTop
        : 0;

    setTheme((previous) =>
      previous === "dark"
        ? "light"
        : "dark"
    );

    requestAnimationFrame(() => {
      window.scrollTo({
        top: windowScroll,
        behavior: "instant",
      });

      if (sidebarRef.current) {
        sidebarRef.current.scrollTop =
          sidebarScroll;
      }
    });
  };

  /* =========================================================
     ASSIGNMENTS
========================================================= */

  const assignments = DEFAULT_ASSIGNMENTS;

  const pendingAssignments =
    assignments.filter(
      (item) => item.status === "Pending"
    );

  const submittedAssignments =
    assignments.filter(
      (item) => item.status === "Submitted"
    );

  const overdueAssignments =
    assignments.filter(
      (item) => item.status === "Overdue"
    );

  /* =========================================================
     GLOBAL SEARCH
========================================================= */

  const globalSearchResults = useMemo(() => {
    const search =
      searchTerm.trim().toLowerCase();

    if (!search) {
      return [];
    }

    return assignments.filter(
      (assignment) =>
        assignment.name
          .toLowerCase()
          .includes(search) ||
        assignment.subject
          .toLowerCase()
          .includes(search) ||
        assignment.description
          .toLowerCase()
          .includes(search)
    );
  }, [searchTerm]);

  /* =========================================================
     ASSIGNMENT SEARCH
========================================================= */

  const filteredAssignments = useMemo(() => {
    const search =
      assignmentSearch.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const matchesSearch =
        !search ||
        assignment.name
          .toLowerCase()
          .includes(search) ||
        assignment.subject
          .toLowerCase()
          .includes(search) ||
        assignment.description
          .toLowerCase()
          .includes(search);

      const matchesFilter =
        assignmentFilter === "All" ||
        assignment.status ===
          assignmentFilter;

      return (
        matchesSearch && matchesFilter
      );
    });
  }, [
    assignmentSearch,
    assignmentFilter,
  ]);

  /* =========================================================
     NAVIGATION
========================================================= */

  const navigate = (page) => {
    setActivePage(page);
    setMobileMenuOpen(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  /* =========================================================
     NAV ITEMS
========================================================= */

  const navItems = [
    {
      name: "Dashboard",
      icon: "⌂",
    },
    {
      name: "Assignments",
      label: "My Assignments",
      icon: "▦",
    },
    {
      name: "Pending",
      icon: "◷",
      count: pendingAssignments.length,
    },
    {
      name: "Submitted",
      icon: "✓",
      count: submittedAssignments.length,
    },
    {
      name: "Overdue",
      icon: "!",
      count: overdueAssignments.length,
      danger: true,
    },
    {
      name: "Performance",
      label: "My Performance",
      icon: "↗",
    },
    {
      name: "Calendar",
      icon: "□",
    },
    {
      name: "Resources",
      icon: "▱",
    },
    {
      name: "Profile",
      icon: "♟",
    },
    {
      name: "Settings",
      icon: "⚙",
    },
  ];

  /* =========================================================
     CALENDAR FUNCTIONS
========================================================= */

  const previousMonth = () => {
    setCalendarDate(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() - 1,
          1
        )
    );

    setSelectedDate(null);
  };

  const nextMonth = () => {
    setCalendarDate(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + 1,
          1
        )
    );

    setSelectedDate(null);
  };

  const goToToday = () => {
    const now = new Date();

    setCalendarDate(
      new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      )
    );

    setSelectedDate(getDateKey(now));
  };

  const calendarMonthName =
    calendarDate.toLocaleDateString(
      "en-US",
      {
        month: "long",
      }
    );

  const calendarYear =
    calendarDate.getFullYear();

  const calendarDays = useMemo(() => {
    const year =
      calendarDate.getFullYear();

    const month =
      calendarDate.getMonth();

    const firstDay =
      new Date(
        year,
        month,
        1
      ).getDay();

    const daysInMonth =
      new Date(
        year,
        month + 1,
        0
      ).getDate();

    const previousMonthDays =
      new Date(
        year,
        month,
        0
      ).getDate();

    const days = [];

    /* Previous month */

    for (
      let i = firstDay - 1;
      i >= 0;
      i--
    ) {
      const day =
        previousMonthDays - i;

      const date = new Date(
        year,
        month - 1,
        day
      );

      days.push({
        date,
        day,
        currentMonth: false,
        key: getDateKey(date),
      });
    }

    /* Current month */

    for (
      let day = 1;
      day <= daysInMonth;
      day++
    ) {
      const date = new Date(
        year,
        month,
        day
      );

      days.push({
        date,
        day,
        currentMonth: true,
        key: getDateKey(date),
      });
    }

    /* Next month */

    let nextDay = 1;

    while (days.length < 42) {
      const date = new Date(
        year,
        month + 1,
        nextDay
      );

      days.push({
        date,
        day: nextDay,
        currentMonth: false,
        key: getDateKey(date),
      });

      nextDay++;
    }

    return days;
  }, [calendarDate]);

  const assignmentsByDate = useMemo(() => {
    const map = {};

    assignments.forEach((assignment) => {
      const key =
        getAssignmentDateKey(
          assignment.deadline
        );

      if (!map[key]) {
        map[key] = [];
      }

      map[key].push(assignment);
    });

    return map;
  }, [assignments]);

  const selectedDateAssignments =
    selectedDate
      ? assignmentsByDate[selectedDate] ||
        []
      : [];

  /* =========================================================
     ASSIGNMENT CARD
========================================================= */

  const AssignmentCard = ({
    assignment,
  }) => {
    const deadline = formatDeadline(
      assignment.deadline
    );

    return (
      <article className="assignment-card">
        <div className="assignment-card-top">
          <div className="assignment-icon">
            {assignment.icon}
          </div>

          <span
            className={`status ${assignment.status.toLowerCase()}`}
          >
            {assignment.status}
          </span>
        </div>

        <h2>{assignment.name}</h2>

        <h3>{assignment.subject}</h3>

        <p className="assignment-description">
          {assignment.description}
        </p>

        <div className="deadline-box">
          <div>
            <small>Deadline</small>

            <strong>
              {deadline.date}
            </strong>
          </div>

          <div>
            <small>Time</small>

            <strong>
              {deadline.time}
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="primary-btn"
          onClick={() =>
            setSelectedAssignment(
              assignment
            )
          }
        >
          Open Assignment →
        </button>
      </article>
    );
  };

  /* =========================================================
     ASSIGNMENTS PAGE
========================================================= */

  const AssignmentsPage = ({
    title = "My Assignments",
    data = filteredAssignments,
  }) => (
    <>
      <PageHeader
        title={title}
        description="Track, manage and submit your academic work."
      />

      <div className="assignment-toolbar">
        <strong>
          {data.length}{" "}
          {data.length === 1
            ? "assignment"
            : "assignments"}
        </strong>

        <div className="assignment-search">
          <span>⌕</span>

          <input
            type="text"
            value={assignmentSearch}
            onChange={(event) =>
              setAssignmentSearch(
                event.target.value
              )
            }
            placeholder="Search assignments..."
            autoComplete="off"
          />
        </div>

        <div className="filter-buttons">
          {[
            "All",
            "Pending",
            "Submitted",
            "Overdue",
          ].map((filter) => (
            <button
              type="button"
              key={filter}
              className={
                assignmentFilter === filter
                  ? "selected"
                  : ""
              }
              onClick={() =>
                setAssignmentFilter(
                  filter
                )
              }
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {data.length > 0 ? (
        <div className="assignment-grid">
          {data.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div>✓</div>

          <h2>
            No assignments found
          </h2>

          <p>
            Try another search or select
            a different filter.
          </p>
        </div>
      )}
    </>
  );

  /* =========================================================
     DASHBOARD PAGE
========================================================= */

  const DashboardPage = () => (
    <>
      <section className="welcome-section">
        <div>
          <h1>
            Welcome back,{" "}
            <span>{studentName}</span> 👋
          </h1>

          <p>
            Let's make today productive
            and one step closer to success.
          </p>
        </div>

        <div className="focus-card">
          <div>
            <small>
              Focus of the Day
            </small>

            <strong>
              Stay consistent and
              <br />
              finish what you start.
            </strong>
          </div>

          <div className="target-icon">
            ◎
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <div
          className="stat-card purple-card"
          onClick={() =>
            navigate("Assignments")
          }
        >
          <div className="stat-icon">
            ▣
          </div>

          <div className="stat-details">
            <small>
              Total Assignments
            </small>

            <strong>
              {assignments.length}
            </strong>

            <span>
              All time
            </span>
          </div>

          <div className="mini-chart purple-chart">
            ╱╲╱╲╱╲
          </div>
        </div>

        <div
          className="stat-card orange-card"
          onClick={() =>
            navigate("Pending")
          }
        >
          <div className="stat-icon">
            ◷
          </div>

          <div className="stat-details">
            <small>Pending</small>

            <strong>
              {String(
                pendingAssignments.length
              ).padStart(2, "0")}
            </strong>

            <span>
              Due soon
            </span>
          </div>

          <div className="mini-chart orange-chart">
            ╱╲╱╲╱╲
          </div>
        </div>

        <div
          className="stat-card green-card"
          onClick={() =>
            navigate("Submitted")
          }
        >
          <div className="stat-icon">
            ✓
          </div>

          <div className="stat-details">
            <small>
              Submitted
            </small>

            <strong>
              {String(
                submittedAssignments.length
              ).padStart(2, "0")}
            </strong>

            <span>
              Completed
            </span>
          </div>

          <div className="mini-chart green-chart">
            ╱╲╱╲╱╲
          </div>
        </div>

        <div
          className="stat-card red-card"
          onClick={() =>
            navigate("Overdue")
          }
        >
          <div className="stat-icon">
            !
          </div>

          <div className="stat-details">
            <small>
              Overdue
            </small>

            <strong>
              {String(
                overdueAssignments.length
              ).padStart(2, "0")}
            </strong>

            <span>
              Needs attention
            </span>
          </div>

          <div className="mini-chart red-chart">
            ╱╲╱╲╱╲
          </div>
        </div>
      </section>

      <section className="panel progress-panel">
        <div className="panel-header">
          <h2>
            My Progress Overview
          </h2>

          <button type="button">
            This Month⌄
          </button>
        </div>

        <div className="progress-content">
          <div className="progress-ring">
            <div>
              <strong>25%</strong>

              <span>
                Overall Progress
              </span>
            </div>
          </div>

          <div className="progress-bars">
            <div className="progress-item">
              <div>
                <span>
                  On-time Rate
                </span>

                <strong>92%</strong>
              </div>

              <div className="bar">
                <div
                  className="bar-fill green-fill"
                  style={{
                    width: "92%",
                  }}
                />
              </div>
            </div>

            <div className="progress-item">
              <div>
                <span>
                  Submission Rate
                </span>

                <strong>25%</strong>
              </div>

              <div className="bar">
                <div
                  className="bar-fill purple-fill"
                  style={{
                    width: "25%",
                  }}
                />
              </div>
            </div>

            <div className="progress-item">
              <div>
                <span>
                  Average Score
                </span>

                <strong>84%</strong>
              </div>

              <div className="bar">
                <div
                  className="bar-fill blue-fill"
                  style={{
                    width: "84%",
                  }}
                />
              </div>
            </div>

            <p className="progress-message">
              ↑ Keep going! Your progress
              updates as you submit work.
            </p>
          </div>
        </div>
      </section>

      <section className="panel deadlines-panel">
        <div className="panel-header">
          <h2>
            Upcoming Deadlines
          </h2>

          <button
            type="button"
            onClick={() =>
              navigate("Assignments")
            }
          >
            View all →
          </button>
        </div>

        <div className="deadline-list">
          {pendingAssignments.map(
            (assignment) => {
              const deadline =
                formatDeadline(
                  assignment.deadline
                );

              return (
                <div
                  className="deadline-item"
                  key={assignment.id}
                >
                  <div className="assignment-icon">
                    {assignment.icon}
                  </div>

                  <div className="assignment-info">
                    <strong>
                      {assignment.name}
                    </strong>

                    <small>
                      {assignment.subject}
                    </small>
                  </div>

                  <div className="deadline-date">
                    <strong>
                      {deadline.date}
                    </strong>

                    <small>
                      {deadline.time}
                    </small>
                  </div>

                  <span className="status pending">
                    Pending
                  </span>
                </div>
              );
            }
          )}
        </div>
      </section>
    </>
  );

  /* =========================================================
     PERFORMANCE
========================================================= */

  const PerformancePage = () => (
    <>
      <PageHeader
        title="My Performance"
        description="See how consistently you're completing your academic work."
      />

      <div className="performance-grid">
        <div className="performance-card purple-performance">
          <span className="performance-icon">
            ↗
          </span>

          <small>
            Submission Rate
          </small>

          <strong>25%</strong>

          <p>
            Based on your current
            assignments.
          </p>
        </div>

        <div className="performance-card blue-performance">
          <span className="performance-icon">
            ★
          </span>

          <small>
            Average Score
          </small>

          <strong>84%</strong>

          <p>
            Your current average
            academic score.
          </p>
        </div>

        <div className="performance-card green-performance">
          <span className="performance-icon">
            ✓
          </span>

          <small>
            On-time Rate
          </small>

          <strong>92%</strong>

          <p>
            Keep submitting before
            deadlines.
          </p>
        </div>
      </div>
    </>
  );

  /* =========================================================
     CALENDAR PAGE
========================================================= */

  const CalendarPage = () => (
    <>
      <PageHeader
        title="Calendar"
        description="View your assignment deadlines and academic schedule."
      />

      <div className="calendar-layout">
        <section className="panel calendar-panel">
          <div className="calendar-header">
            <div>
              <h2>
                {calendarMonthName}{" "}
                {calendarYear}
              </h2>

              <p>
                {assignments.length} assignment
                deadlines
              </p>
            </div>

            <div className="calendar-controls">
              <button
                type="button"
                onClick={goToToday}
              >
                Today
              </button>

              <button
                type="button"
                onClick={previousMonth}
              >
                ‹
              </button>

              <button
                type="button"
                onClick={nextMonth}
              >
                ›
              </button>
            </div>
          </div>

          <div className="calendar-weekdays">
            {[
              "Sun",
              "Mon",
              "Tue",
              "Wed",
              "Thu",
              "Fri",
              "Sat",
            ].map((day) => (
              <div key={day}>
                {day}
              </div>
            ))}
          </div>

          <div className="calendar-grid">
            {calendarDays.map(
              (calendarDay) => {
                const dayAssignments =
                  assignmentsByDate[
                    calendarDay.key
                  ] || [];

                const isToday =
                  calendarDay.key ===
                  getDateKey(new Date());

                const isSelected =
                  selectedDate ===
                  calendarDay.key;

                return (
                  <button
                    type="button"
                    key={calendarDay.key}
                    className={`calendar-day ${
                      calendarDay.currentMonth
                        ? ""
                        : "outside-month"
                    } ${
                      isToday
                        ? "today"
                        : ""
                    } ${
                      isSelected
                        ? "selected"
                        : ""
                    }`}
                    onClick={() =>
                      setSelectedDate(
                        calendarDay.key
                      )
                    }
                  >
                    <span className="calendar-number">
                      {calendarDay.day}
                    </span>

                    {dayAssignments.length >
                      0 && (
                      <div className="calendar-events">
                        {dayAssignments
                          .slice(0, 2)
                          .map(
                            (
                              assignment
                            ) => (
                              <span
                                key={
                                  assignment.id
                                }
                                className={`calendar-event ${
                                  assignment.status.toLowerCase()
                                }`}
                              >
                                {
                                  assignment.name
                                }
                              </span>
                            )
                          )}

                        {dayAssignments.length >
                          2 && (
                          <small>
                            +
                            {dayAssignments.length -
                              2}{" "}
                            more
                          </small>
                        )}
                      </div>
                    )}
                  </button>
                );
              }
            )}
          </div>
        </section>

        <aside className="calendar-side panel">
          <div className="panel-header">
            <h2>
              {selectedDate
                ? new Date(
                    `${selectedDate}T00:00:00`
                  ).toLocaleDateString(
                    "en-US",
                    {
                      weekday:
                        "long",
                      month:
                        "long",
                      day: "numeric",
                    }
                  )
                : "Select a date"}
            </h2>
          </div>

          {!selectedDate ? (
            <div className="calendar-empty">
              <div>□</div>

              <h3>
                Choose a date
              </h3>

              <p>
                Click any date to see
                assignments due that day.
              </p>
            </div>
          ) : selectedDateAssignments.length >
            0 ? (
            <div className="calendar-assignment-list">
              {selectedDateAssignments.map(
                (assignment) => (
                  <button
                    type="button"
                    className="calendar-assignment"
                    key={assignment.id}
                    onClick={() =>
                      setSelectedAssignment(
                        assignment
                      )
                    }
                  >
                    <div className="assignment-icon">
                      {assignment.icon}
                    </div>

                    <div>
                      <strong>
                        {assignment.name}
                      </strong>

                      <small>
                        {assignment.subject}
                      </small>

                      <span>
                        {formatDeadline(
                          assignment.deadline
                        ).time}
                      </span>
                    </div>

                    <b>→</b>
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="calendar-empty">
              <div>✓</div>

              <h3>
                No assignments
              </h3>

              <p>
                Nothing is due on this
                date.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );

  /* =========================================================
     SIMPLE PAGE
========================================================= */

  const SimplePage = ({
    title,
    description,
    icon,
  }) => (
    <>
      <PageHeader
        title={title}
        description={description}
      />

      <div className="simple-page-card">
        <div className="simple-page-icon">
          {icon}
        </div>

        <h2>{title}</h2>

        <p>
          This section is ready for the
          next stage of your AssignTrack
          application.
        </p>
      </div>
    </>
  );

  /* =========================================================
     PAGE RENDER
========================================================= */

  const renderPage = () => {
    switch (activePage) {
      case "Dashboard":
        return <DashboardPage />;

      case "Assignments":
        return <AssignmentsPage />;

      case "Pending":
        return (
          <AssignmentsPage
            title="Pending Assignments"
            data={filteredAssignments.filter(
              (item) =>
                item.status ===
                "Pending"
            )}
          />
        );

      case "Submitted":
        return (
          <AssignmentsPage
            title="Submitted Assignments"
            data={filteredAssignments.filter(
              (item) =>
                item.status ===
                "Submitted"
            )}
          />
        );

      case "Overdue":
        return (
          <AssignmentsPage
            title="Overdue Assignments"
            data={filteredAssignments.filter(
              (item) =>
                item.status ===
                "Overdue"
            )}
          />
        );

      case "Performance":
        return <PerformancePage />;

      case "Calendar":
        return <CalendarPage />;

      case "Resources":
        return (
          <SimplePage
            title="Resources"
            description="Access study materials and academic resources."
            icon="▱"
          />
        );

      case "Profile":
        return (
          <SimplePage
            title="Profile"
            description="Manage your student profile."
            icon="♟"
          />
        );

      case "Settings":
        return (
          <SimplePage
            title="Settings"
            description="Manage your AssignTrack preferences."
            icon="⚙"
          />
        );

      default:
        return <DashboardPage />;
    }
  };

  /* =========================================================
     FINAL JSX
========================================================= */

  return (
    <div
      className={`student-app ${theme}`}
    >
      <Sidebar
        activePage={activePage}
        navigate={navigate}
        navItems={navItems}
        theme={theme}
        changeTheme={changeTheme}
        onLogout={onLogout}
        mobileMenuOpen={mobileMenuOpen}
        sidebarRef={sidebarRef}
      />

      {mobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() =>
            setMobileMenuOpen(false)
          }
        />
      )}

      <main className="main-content">
        <Topbar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          globalSearchResults={
            globalSearchResults
          }
          setSelectedAssignment={
            setSelectedAssignment
          }
          setMobileMenuOpen={
            setMobileMenuOpen
          }
          studentName={studentName}
          studentUsername={
            studentUsername
          }
        />

        <div className="dashboard-container">
          {renderPage()}
        </div>
      </main>

      {/* =====================================================
          ASSIGNMENT MODAL
      ===================================================== */}

      {selectedAssignment && (
        <div
          className="modal-overlay"
          onMouseDown={() =>
            setSelectedAssignment(null)
          }
        >
          <div
            className="assignment-modal"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <button
              type="button"
              className="close-modal"
              onClick={() =>
                setSelectedAssignment(
                  null
                )
              }
            >
              ×
            </button>

            <span
              className={`status ${selectedAssignment.status.toLowerCase()}`}
            >
              {selectedAssignment.status}
            </span>

            <div className="modal-icon">
              {selectedAssignment.icon}
            </div>

            <h2>
              {selectedAssignment.name}
            </h2>

            <h3>
              {selectedAssignment.subject}
            </h3>

            <div className="modal-section">
              <h4>
                Description
              </h4>

              <p>
                {
                  selectedAssignment.description
                }
              </p>
            </div>

            {selectedAssignment.attachment && (
              <div className="modal-section">
                <h4>
                  Attachments
                </h4>

                <div className="attachment-box">
                  📄

                  <span>
                    {
                      selectedAssignment.attachment
                    }
                  </span>
                </div>
              </div>
            )}

            <div className="modal-deadline">
              <div>
                <small>
                  Deadline
                </small>

                <strong>
                  {
                    formatDeadline(
                      selectedAssignment.deadline
                    ).date
                  }
                </strong>
              </div>

              <div>
                <small>
                  Time
                </small>

                <strong>
                  {
                    formatDeadline(
                      selectedAssignment.deadline
                    ).time
                  }
                </strong>
              </div>
            </div>

            {selectedAssignment.status ===
              "Pending" && (
              <div className="upload-box">
                <input
                  type="file"
                  id="assignment-file"
                />

                <label htmlFor="assignment-file">
                  <span>📤</span>

                  <strong>
                    Choose your assignment
                  </strong>

                  <small>
                    Click here to browse
                    files
                  </small>
                </label>

                <button
                  type="button"
                  className="primary-btn"
                >
                  Submit Assignment →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}