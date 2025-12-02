// GitHub Issues Viewer
class GitHubIssuesViewer {
  constructor() {
    this.currentFilter = "all";
    this.allIssues = [];
    this.filteredIssues = [];
    this.init();
  }

  init() {
    const searchBtn = document.getElementById("searchBtn");
    const repoInput = document.getElementById("repoInput");
    const filterBtns = document.querySelectorAll(".filter-btn");

    // Search button click
    searchBtn.addEventListener("click", () => this.loadIssues());

    // Enter key in input
    repoInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        this.loadIssues();
      }
    });

    // Filter buttons
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.currentFilter = btn.dataset.filter;
        this.filterIssues();
      });
    });

    // Load default repository on page load
    this.loadIssues();
  }

  async loadIssues() {
    const repoInput = document.getElementById("repoInput");
    const repo = repoInput.value.trim();

    if (!repo) {
      this.showError("Please enter a repository name (e.g., facebook/react)");
      return;
    }

    // Validate format
    if (!/^[\w\.-]+\/[\w\.-]+$/.test(repo)) {
      this.showError(
        "Invalid repository format. Please use: owner/repository (e.g., facebook/react)"
      );
      return;
    }

    this.showLoading(true);
    this.hideError();

    try {
      const response = await fetch(
        `https://api.github.com/repos/${repo}/issues?state=all&per_page=100&sort=created&direction=desc`
      );

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Repository not found. Please check the repository name.");
        } else if (response.status === 403) {
          throw new Error(
            "API rate limit exceeded. Please wait a moment and try again."
          );
        } else {
          throw new Error(`Failed to load issues: ${response.statusText}`);
        }
      }

      const issues = await response.json();

      // Filter out pull requests (they appear in issues API)
      this.allIssues = issues.filter(
        (issue) => !issue.pull_request
      );

      this.filterIssues();
    } catch (error) {
      this.showError(error.message);
      this.allIssues = [];
      this.renderIssues([]);
    } finally {
      this.showLoading(false);
    }
  }

  filterIssues() {
    if (this.currentFilter === "all") {
      this.filteredIssues = this.allIssues;
    } else {
      this.filteredIssues = this.allIssues.filter(
        (issue) => issue.state === this.currentFilter
      );
    }

    this.updateIssueCount();
    this.renderIssues(this.filteredIssues);
  }

  updateIssueCount() {
    const issueCount = document.getElementById("issueCount");
    issueCount.textContent = this.filteredIssues.length;
  }

  renderIssues(issues) {
    const container = document.getElementById("issuesContainer");

    if (issues.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-inbox"></i>
          <h2>No issues found</h2>
          <p>${
            this.allIssues.length === 0
              ? "This repository has no issues or the repository doesn't exist."
              : `No ${this.currentFilter} issues found.`
          }</p>
        </div>
      `;
      return;
    }

    container.innerHTML = issues
      .map((issue) => this.createIssueCard(issue))
      .join("");
  }

  createIssueCard(issue) {
    const createdDate = new Date(issue.created_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

    const labels = issue.labels
      .map((label) => this.createLabel(label))
      .join("");

    return `
      <div class="issue-card" onclick="window.open('${issue.html_url}', '_blank')">
        <div class="issue-header">
          <div class="issue-status ${issue.state}">
            <i class="fas fa-${issue.state === "open" ? "circle" : "check-circle"}"></i>
            <span>${issue.state}</span>
          </div>
          <div class="issue-content">
            <h3 class="issue-title">
              <a href="${issue.html_url}" target="_blank" onclick="event.stopPropagation()">
                #${issue.number} ${this.escapeHtml(issue.title)}
              </a>
            </h3>
            <div class="issue-meta">
              <div class="issue-meta-item">
                <i class="fas fa-user"></i>
                <span>${this.escapeHtml(issue.user.login)}</span>
              </div>
              <div class="issue-meta-item">
                <i class="fas fa-calendar"></i>
                <span>${createdDate}</span>
              </div>
              <div class="issue-meta-item">
                <i class="fas fa-comments"></i>
                <span>${issue.comments} comments</span>
              </div>
            </div>
            ${labels ? `<div class="issue-labels">${labels}</div>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  createLabel(label) {
    const labelName = this.escapeHtml(label.name.toLowerCase());
    let labelClass = "label-default";

    // Categorize labels by common patterns
    if (labelName.includes("bug") || labelName.includes("error")) {
      labelClass = "label-bug";
    } else if (
      labelName.includes("enhancement") ||
      labelName.includes("improvement")
    ) {
      labelClass = "label-enhancement";
    } else if (
      labelName.includes("feature") ||
      labelName.includes("new")
    ) {
      labelClass = "label-feature";
    } else if (
      labelName.includes("doc") ||
      labelName.includes("documentation")
    ) {
      labelClass = "label-documentation";
    }

    return `<span class="label ${labelClass}">${this.escapeHtml(label.name)}</span>`;
  }

  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  showLoading(show) {
    const loading = document.getElementById("loading");
    if (show) {
      loading.classList.add("show");
    } else {
      loading.classList.remove("show");
    }
  }

  showError(message) {
    const errorMessage = document.getElementById("errorMessage");
    errorMessage.textContent = message;
    errorMessage.classList.add("show");
  }

  hideError() {
    const errorMessage = document.getElementById("errorMessage");
    errorMessage.classList.remove("show");
  }
}

// Initialize the app when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new GitHubIssuesViewer();
});

