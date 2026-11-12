import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { ActivityIndicator, Chip, Divider, IconButton, Surface, Text } from "react-native-paper";
import { ScreenContainer } from "@/components/ScreenContainer";
import { AppCard } from "@/components/AppCard";
import { AppButton } from "@/components/AppButton";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/theme/ThemeProvider";
import { spacing } from "@/theme/tokens";
import {
  fetchAgentHistory,
  fetchSuggestedPrompts,
  sendAgentChatMessage,
} from "@/features/agents/agentsApi";
import { AgentChatMessage, ToolTraceItem } from "@/features/agents/types";

export default function AiAssistantScreen() {
  const { palette } = useAppTheme();
  const colors = palette;
  const user = useAuthStore((s) => s.user);
  const role = user?.role ?? "student";

  const agentTitle =
    role === "teacher"
      ? "Assessment & Grading Agent"
      : role === "counselor" || role === "admin"
        ? "Student Success Agent"
        : "Student Learning Agent";

  const agentRoleSubtitle =
    role === "teacher"
      ? "Teacher Grading & Rubric Assistant"
      : role === "counselor" || role === "admin"
        ? "Counselor & Retention Advisor"
        : "Adaptive Academic Tutor";

  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [suggestedPrompts, setSuggestedPrompts] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [expandedTraceKey, setExpandedTraceKey] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    // Load suggested prompts
    fetchSuggestedPrompts()
      .then((prompts) => {
        setSuggestedPrompts(prompts);
      })
      .catch(() => {
        setSuggestedPrompts(
          role === "student"
            ? ["What are my weak concepts?", "Explain Dynamic Programming", "Give me a practice quiz"]
            : role === "teacher"
              ? ["Draft rubric for CS301", "Inspect OCR extractions", "Explain partial credit"]
              : ["Analyze retention risk for student Aarav Kumar", "Show cohort risk distribution"]
        );
      });

    // Load history
    fetchAgentHistory()
      .then((history) => {
        if (history && history.length > 0) {
          const loaded: AgentChatMessage[] = [];
          // History returned desc, reverse to chronological
          [...history].reverse().forEach((item) => {
            loaded.push({
              id: `${item.id}-user`,
              sender: "user",
              text: item.user_message,
              timestamp: item.created_at,
            });
            loaded.push({
              id: `${item.id}-agent`,
              sender: "agent",
              text: item.assistant_response,
              tool_calls: item.tool_calls,
              source_references: item.source_references,
              timestamp: item.created_at,
            });
          });
          setMessages(loaded);
        } else {
          // Welcome greeting
          setMessages([
            {
              id: "welcome-msg",
              sender: "agent",
              text: `Hello ${user?.full_name ?? "there"}! I am your **${agentTitle}**. How can I help you today?`,
              agent_name: agentTitle,
              agent_role: agentRoleSubtitle,
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      })
      .catch(() => {
        setMessages([
          {
            id: "welcome-fallback",
            sender: "agent",
            text: `Welcome! I am your **${agentTitle}**. Ask me any syllabus, assessment, or learning question.`,
            timestamp: new Date().toISOString(),
          },
        ]);
      });
  }, [role, user?.full_name, agentTitle, agentRoleSubtitle]);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText ?? inputText).trim();
    if (!textToSend || isSending) return;

    setInputText("");
    const userMsgId = `user-${Date.now()}`;
    const userMsg: AgentChatMessage = {
      id: userMsgId,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsSending(true);

    try {
      const res = await sendAgentChatMessage(textToSend, "en");
      const agentMsg: AgentChatMessage = {
        id: `agent-${Date.now()}`,
        sender: "agent",
        text: res.response_text,
        agent_name: res.agent_name,
        agent_role: res.agent_role,
        tool_calls: res.tool_calls,
        source_references: res.source_references,
        suggested_prompts: res.suggested_prompts,
        voice_ready_text: res.voice_ready_text,
        timestamp: res.timestamp,
      };

      setMessages((prev) => [...prev, agentMsg]);
      if (res.suggested_prompts && res.suggested_prompts.length > 0) {
        setSuggestedPrompts(res.suggested_prompts);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "agent",
          text: `⚠️ Error contacting ${agentTitle}: ${err?.message || "Please check your network."}`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsSending(false);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const renderToolCall = (tool: ToolTraceItem, idx: number, msgId: string) => {
    const key = `${msgId}-tool-${idx}`;
    const isExpanded = expandedTraceKey === key;

    return (
      <View key={key} style={styles.toolTraceBox}>
        <TouchableOpacity
          style={styles.toolTraceHeader}
          onPress={() => setExpandedTraceKey(isExpanded ? null : key)}
        >
          <View style={styles.toolHeaderLeft}>
            <Chip icon="tools" compact style={styles.toolChip}>
              {tool.tool_name}
            </Chip>
            <Text style={[styles.toolSummary, { color: colors.textSecondary }]}>
              {tool.summary}
            </Text>
          </View>
          <Text style={{ color: colors.primary, fontSize: 11, fontWeight: "600" }}>
            {isExpanded ? "Hide" : "Inspect"}
          </Text>
        </TouchableOpacity>

        {isExpanded && (
          <Surface style={[styles.toolDetailsSurface, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.traceTitle, { color: colors.textSecondary }]}>Arguments:</Text>
            <Text style={styles.traceCode}>{JSON.stringify(tool.arguments, null, 2)}</Text>
            <Text style={[styles.traceTitle, { color: colors.textSecondary, marginTop: 4 }]}>
              Result:
            </Text>
            <Text style={styles.traceCode}>{tool.result_preview}</Text>
          </Surface>
        )}
      </View>
    );
  };

  const renderMessageItem = ({ item }: { item: AgentChatMessage }) => {
    const isUser = item.sender === "user";

    return (
      <View
        style={[
          styles.msgContainer,
          isUser ? styles.msgContainerUser : styles.msgContainerAgent,
        ]}
      >
        {!isUser && (
          <View style={styles.agentBadgeRow}>
            <Text style={[styles.agentHeaderName, { color: colors.primary }]}>
              🤖 {item.agent_name || agentTitle}
            </Text>
            <Text style={[styles.agentHeaderRole, { color: colors.textSecondary }]}>
              • {item.agent_role || agentRoleSubtitle}
            </Text>
          </View>
        )}

        <Surface
          style={[
            styles.bubble,
            isUser
              ? [styles.userBubble, { backgroundColor: colors.primary }]
              : [styles.agentBubble, { backgroundColor: colors.surface, borderColor: colors.border }],
          ]}
        >
          <Text
            style={[
              styles.msgText,
              { color: isUser ? "#FFFFFF" : colors.textPrimary },
            ]}
          >
            {item.text}
          </Text>

          {/* Render Tool Calls if present */}
          {item.tool_calls && item.tool_calls.length > 0 && (
            <View style={styles.toolsSection}>
              <Divider style={styles.divider} />
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                Specialized Tool Executions:
              </Text>
              {item.tool_calls.map((t, i) => renderToolCall(t, i, item.id))}
            </View>
          )}

          {/* Render Grounded Sources if present */}
          {item.source_references && item.source_references.length > 0 && (
            <View style={styles.citationsSection}>
              <Divider style={styles.divider} />
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                Curriculum RAG Grounding:
              </Text>
              {item.source_references.map((src, i) => (
                <View key={`src-${i}`} style={styles.sourceRow}>
                  <Text style={[styles.sourceTitle, { color: colors.primary }]}>
                    📄 {src.title || "Approved Syllabus Chunk"}
                  </Text>
                  {src.snippet && (
                    <Text style={[styles.sourceSnippet, { color: colors.textSecondary }]}>
                      "{src.snippet}"
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </Surface>
      </View>
    );
  };

  return (
    <ScreenContainer scrollable={false}>
      {/* Top Banner */}
      <Surface style={[styles.agentHeaderBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.agentTitleRow}>
          <Text style={[styles.agentBannerTitle, { color: colors.textPrimary }]}>
            {agentTitle}
          </Text>
          <Chip icon="check-decagram" compact style={styles.verifiedChip}>
            Role Guarded
          </Chip>
        </View>
        <Text style={[styles.agentBannerSubtitle, { color: colors.textSecondary }]}>
          {agentRoleSubtitle} • Grounded RAG, OCR & Retention ML Tools
        </Text>
      </Surface>

      {/* Suggested prompts chips */}
      {suggestedPrompts.length > 0 && (
        <View style={styles.suggestedContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestedScroll}>
            {suggestedPrompts.map((p, idx) => (
              <Chip
                key={`prompt-${idx}`}
                mode="outlined"
                style={styles.promptChip}
                textStyle={{ fontSize: 12 }}
                onPress={() => handleSend(p)}
              >
                {p}
              </Chip>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Chat Messages */}
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageItem}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {isSending && (
          <View style={styles.sendingIndicator}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[styles.sendingText, { color: colors.textSecondary }]}>
              {agentTitle} is executing specialized tools...
            </Text>
          </View>
        )}

        {/* Bottom Input Area */}
        <Surface style={[styles.inputBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TextInput
            style={[styles.textInput, { color: colors.textPrimary }]}
            placeholder={`Ask ${agentTitle}...`}
            placeholderTextColor={colors.textSecondary}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={1000}
          />
          <IconButton
            icon="send"
            mode="contained"
            containerColor={colors.primary}
            iconColor="#FFFFFF"
            size={20}
            disabled={!inputText.trim() || isSending}
            onPress={() => handleSend()}
          />
        </Surface>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  agentHeaderBanner: {
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  agentTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  agentBannerTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  verifiedChip: {
    height: 26,
  },
  agentBannerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  suggestedContainer: {
    marginVertical: spacing.xs,
  },
  suggestedScroll: {
    gap: spacing.xs,
    paddingHorizontal: 2,
  },
  promptChip: {
    height: 32,
  },
  keyboardContainer: {
    flex: 1,
  },
  listContent: {
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  msgContainer: {
    marginVertical: 4,
    maxWidth: "92%",
  },
  msgContainerUser: {
    alignSelf: "flex-end",
  },
  msgContainerAgent: {
    alignSelf: "flex-start",
  },
  agentBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    marginLeft: 4,
  },
  agentHeaderName: {
    fontSize: 12,
    fontWeight: "700",
  },
  agentHeaderRole: {
    fontSize: 11,
    marginLeft: 4,
  },
  bubble: {
    borderRadius: 14,
    padding: spacing.md,
  },
  userBubble: {
    borderBottomRightRadius: 2,
  },
  agentBubble: {
    borderBottomLeftRadius: 2,
    borderWidth: 1,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 21,
  },
  divider: {
    marginVertical: spacing.sm,
  },
  toolsSection: {
    marginTop: 4,
  },
  sectionSubtitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  toolTraceBox: {
    marginVertical: 3,
  },
  toolTraceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.03)",
    padding: 6,
    borderRadius: 8,
  },
  toolHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 6,
  },
  toolChip: {
    height: 24,
    marginRight: 6,
  },
  toolSummary: {
    fontSize: 11,
    flex: 1,
  },
  toolDetailsSurface: {
    padding: spacing.sm,
    borderRadius: 8,
    marginTop: 4,
  },
  traceTitle: {
    fontSize: 10,
    fontWeight: "700",
  },
  traceCode: {
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 10,
  },
  citationsSection: {
    marginTop: 4,
  },
  sourceRow: {
    marginVertical: 2,
  },
  sourceTitle: {
    fontSize: 11,
    fontWeight: "600",
  },
  sourceSnippet: {
    fontSize: 11,
    fontStyle: "italic",
    lineHeight: 16,
  },
  sendingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  sendingText: {
    fontSize: 12,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 90,
    paddingHorizontal: spacing.sm,
    fontSize: 14,
  },
});
