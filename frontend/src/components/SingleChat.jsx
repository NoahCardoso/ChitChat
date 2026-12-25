import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChatState } from "../Context/ChatProvider";
import { Box, FormControl, IconButton, Input, Spinner, Text, useToast } from "@chakra-ui/react";
import { ArrowBackIcon } from "@chakra-ui/icons";
import { getSender, getSenderFull } from "../config/ChatLogics";
import ProfileModal from "./extras/ProfileModal";
import UpdateGroupChatModal from "./extras/UpdateGroupChatModal";
import axios from "axios";
import "./styles.css";
import ScrollableChat from "./ScrollableChat";
import io from "socket.io-client";
import Lottie from "react-lottie";
import animationData from "../animations/typing.json";

const TYPING_TIMEOUT_MS = 3000;

const lottieOptions = {
  loop: true,
  autoplay: true,
  animationData,
  rendererSettings: {
    preserveAspectRatio: "xMidYMid slice",
  },
};

const SingleChat = ({ fetchAgain, setFetchAgain}) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const socketRef = useRef(null);
  const typingTimerRef = useRef(null);

  const { user, selectedChat, setSelectedChat, setNotification } = ChatState();
  const toast = useToast();
  const selectedChatId = selectedChat?.id;

  const stopTyping = useCallback((chatId) => {
    if (!typingTimerRef.current) return;
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = null;
    socketRef.current.emit("stop typing", chatId);
  }, []);

  // One connection for as long as the chat page is open.
  useEffect(() => {
    const socket = io();
    socketRef.current = socket;
    return () => {
      clearTimeout(typingTimerRef.current);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const socket = socketRef.current;

    const onMessage = (message) => {
      if (message.chat.id === selectedChatId) {
        setMessages((prev) => [...prev, message]);
      } else {
        setNotification((prev) => [message, ...prev]);
        setFetchAgain((prev) => !prev);
      }
    };
    const onTyping = (chatId) => chatId === selectedChatId && setIsTyping(true);
    const onStopTyping = (chatId) => chatId === selectedChatId && setIsTyping(false);

    socket.on("message received", onMessage);
    socket.on("typing", onTyping);
    socket.on("stop typing", onStopTyping);
    return () => {
      socket.off("message received", onMessage);
      socket.off("typing", onTyping);
      socket.off("stop typing", onStopTyping);
    };
  }, [selectedChatId, setNotification, setFetchAgain]);

  const fetchMessages = useCallback(async () => {
    if (!selectedChatId) return;
    setLoading(true);
    try {
      const {data} = await axios.get(`/api/message/${selectedChatId}`);
      setMessages(data);
    } catch (error) {
      toast({
        title: "Error Occurred!",
        description: "Failed to load the messages",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom",
      });
    } finally {
      setLoading(false);
    }
  }, [selectedChatId, toast]);

  useEffect(() => {
    if (!selectedChatId) return;
    const socket = socketRef.current;
    const join = () => socket.emit("join chat", selectedChatId);

    setMessages([]);
    fetchMessages();
    if (socket.connected) join();
    socket.on("connect", join); // rejoin after a dropped connection

    return () => {
      stopTyping(selectedChatId);
      setIsTyping(false);
      socket.off("connect", join);
      socket.emit("leave chat", selectedChatId);
    };
  }, [selectedChatId, fetchMessages, stopTyping]);

  const sendMessage = async (event) => {
    if (event.key !== "Enter" || !newMessage.trim()) return;

    stopTyping(selectedChatId);
    setNewMessage("");
    try {
      const {data} = await axios.post("/api/message", {
        content: newMessage,
        chatId: selectedChatId,
      });
      setMessages((prev) => [...prev, data]);
    } catch (error) {
      setNewMessage(newMessage);
      toast({
        title: "Error Occurred!",
        description: "Failed to send the message",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom",
      });
    }
  };

  const typingHandler = (e) => {
    setNewMessage(e.target.value);

    // Announce typing once, then again only after a pause.
    if (!typingTimerRef.current) socketRef.current.emit("typing", selectedChatId);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => stopTyping(selectedChatId), TYPING_TIMEOUT_MS);
  };

  return (<>{selectedChat ? (
  <>
    <Box
      fontSize={{base: "28px", md: "30px"}}
      pb={3}
      px={2}
      w="100%"
      fontFamily="Work sans"
      display="flex"
      justifyContent={{base: "space-between"}}
      alignItems="center"
      width="100%"
    >
      <IconButton
        display={{ base: "flex", md: "none"}}
        icon={<ArrowBackIcon/>}
        onClick={() => setSelectedChat("")}
        
      />
      {!selectedChat.isgroupchat ? (
        <>{getSender(user,selectedChat.users)}
        <ProfileModal user={getSenderFull(user,selectedChat.users)}/>
        </>) : 
      (<>{selectedChat.chatname.toUpperCase()}
      <UpdateGroupChatModal
        fetchAgain={fetchAgain}
        setFetchAgain={setFetchAgain}
        fetchMessages={fetchMessages}
      />
      </>)}
    </Box>
    <Box
      display="flex"
      flexDir="column"
      justifyContent="flex-end"
      p={3}
      bg="#E8E8E8"
      w="100%"
      h="100%"
      borderRadius="lg"
      overflowY="hidden"
    >
      {loading ? (<Spinner size="xl" w={20} h={20} alignSelf="center" margin="auto"/>) : (
        <div className="messages">
          <ScrollableChat messages={messages}/>
        </div>
      )}
      <FormControl onKeyDown={sendMessage} isRequired mt={3}>
        {isTyping?<div>
          <Lottie
            options={lottieOptions}
            width={70}
            style={{ marginBottom: 15, marginLeft: 0}}
          />
        </div> : <></>}
        <Input variant="filled" bg="#E0E0E0" placeholder="Enter a message.." onChange={typingHandler} value={newMessage}/>
      </FormControl>
    </Box>
  </>): 
  (<Box display="flex" alignItems="center" justifyContent="center" height="100%">
    <Text fontSize="3xl" pb={3} fontFamily="Work sans">
      Click on a user to start chatting
    </Text>
  </Box>)}</>);
}

export default SingleChat;