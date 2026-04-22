#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <chrono>

#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#pragma comment(lib, "Ws2_32.lib")
#else
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>
#endif

namespace {
long long nowMs() {
  return std::chrono::duration_cast<std::chrono::milliseconds>(
             std::chrono::system_clock::now().time_since_epoch())
      .count();
}

void debugLog(const std::string &runId,
              const std::string &hypothesisId,
              const std::string &location,
              const std::string &message,
              const std::string &dataJson) {
  // #region agent log
  std::ofstream logFile("debug-3f0adf.log", std::ios::app);
  logFile << "{\"sessionId\":\"3f0adf\",\"runId\":\"" << runId
          << "\",\"hypothesisId\":\"" << hypothesisId
          << "\",\"location\":\"" << location
          << "\",\"message\":\"" << message
          << "\",\"data\":" << dataJson
          << ",\"timestamp\":" << nowMs() << "}\n";
  // #endregion
}

std::string topicsJson() {
  return R"({
  "topics": [
    { "title": "Algebra Foundations", "description": "Variables, equations, and linear expressions." },
    { "title": "Geometry Essentials", "description": "Angles, triangles, circles, and proofs." },
    { "title": "Calculus Intro", "description": "Limits, derivatives, and simple optimization." },
    { "title": "Probability Basics", "description": "Events, outcomes, and expected value." }
  ]
})";
}

std::string challengeJson() {
  return R"({
  "question": "If f(x) = 2x^2 - 3x + 1, what is f(4)?"
})";
}

std::string response(const std::string &status, const std::string &body) {
  std::ostringstream out;
  out << "HTTP/1.1 " << status << "\r\n"
      << "Content-Type: application/json\r\n"
      << "Access-Control-Allow-Origin: *\r\n"
      << "Access-Control-Allow-Methods: GET, OPTIONS\r\n"
      << "Access-Control-Allow-Headers: Content-Type\r\n"
      << "Content-Length: " << body.size() << "\r\n"
      << "Connection: close\r\n\r\n"
      << body;
  return out.str();
}

void closeSocket(int socketFd) {
#ifdef _WIN32
  closesocket(socketFd);
#else
  close(socketFd);
#endif
}
} // namespace

int main() {
  const std::string runId = "run-1";
#ifdef _WIN32
  WSADATA wsaData;
  if (WSAStartup(MAKEWORD(2, 2), &wsaData) != 0) {
    debugLog(runId, "H1", "backend/main.cpp:85", "WSAStartup failed", "{}");
    std::cerr << "WSAStartup failed\n";
    return 1;
  }
#endif

  int serverFd = static_cast<int>(socket(AF_INET, SOCK_STREAM, 0));
  if (serverFd < 0) {
    debugLog(runId, "H1", "backend/main.cpp:92", "socket create failed", "{}");
    std::cerr << "Could not create socket\n";
    return 1;
  }

  sockaddr_in address {};
  address.sin_family = AF_INET;
  address.sin_addr.s_addr = INADDR_ANY;
  address.sin_port = htons(8080);

  int opt = 1;
  setsockopt(serverFd, SOL_SOCKET, SO_REUSEADDR, reinterpret_cast<const char *>(&opt), sizeof(opt));

  if (bind(serverFd, reinterpret_cast<sockaddr *>(&address), sizeof(address)) < 0) {
    debugLog(runId, "H1", "backend/main.cpp:106", "bind failed on port", "{\"port\":8080}");
    std::cerr << "Bind failed on port 8080\n";
    closeSocket(serverFd);
    return 1;
  }

  if (listen(serverFd, 10) < 0) {
    debugLog(runId, "H1", "backend/main.cpp:113", "listen failed", "{}");
    std::cerr << "Listen failed\n";
    closeSocket(serverFd);
    return 1;
  }

  debugLog(runId, "H1", "backend/main.cpp:119", "server listening", "{\"port\":8080}");
  std::cout << "Math backend running on http://localhost:8080\n";

  while (true) {
    sockaddr_in clientAddr {};
    socklen_t clientLen = sizeof(clientAddr);
    int clientFd = static_cast<int>(
        accept(serverFd, reinterpret_cast<sockaddr *>(&clientAddr), &clientLen));

    if (clientFd < 0) {
      continue;
    }

    char buffer[2048] = {0};
    int bytesRead = recv(clientFd, buffer, sizeof(buffer) - 1, 0);
    if (bytesRead <= 0) {
      closeSocket(clientFd);
      continue;
    }

    std::string request(buffer, bytesRead);
    std::string res;

    if (request.rfind("OPTIONS", 0) == 0) {
      debugLog(runId, "H2", "backend/main.cpp:143", "OPTIONS request", "{}");
      res = response("204 No Content", "{}");
    } else if (request.find("GET /api/topics") != std::string::npos) {
      debugLog(runId, "H2", "backend/main.cpp:146", "topics route hit", "{}");
      res = response("200 OK", topicsJson());
    } else if (request.find("GET /api/challenge") != std::string::npos) {
      debugLog(runId, "H2", "backend/main.cpp:149", "challenge route hit", "{}");
      res = response("200 OK", challengeJson());
    } else {
      debugLog(runId, "H2", "backend/main.cpp:152", "unknown route", "{\"bytesRead\":" + std::to_string(bytesRead) + "}");
      res = response("404 Not Found", R"({ "error": "Route not found" })");
    }

    send(clientFd, res.c_str(), static_cast<int>(res.size()), 0);
    closeSocket(clientFd);
  }

  closeSocket(serverFd);
#ifdef _WIN32
  WSACleanup();
#endif
  return 0;
}
